import { it, expect } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionRotate as rotate,
  quaternionMultiply as times,
} from '@danielsimonjr/mathts-functions';
import {
  createFrame,
  solveFrame,
  frameForces,
  frameEnergy,
  frameModes,
  frameSection,
  stepFrame,
  createSpatialBeam,
  createSparseSpatialBeam,
  spatialBeamResponse,
  sparseSpatialBeamResponse,
  spatialBeamSection,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  type BeamElement,
} from '../src/index';

const member = {
  up: [0, 1, 0],
  young: 1000,
  shear: 400,
  area: 0.8,
  density: 1.25,
  iy: 0.001,
  iz: 0.002,
  torsion: 0.003,
  shearRigidity: [8, 12],
};
const fixed = Array<boolean>(6).fill(true);
function base(n = 1, L = 1) {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [(i * L) / n, 0, 0],
      fixed: Array<boolean>(6).fill(!i),
    })),
    elements: Array.from({ length: n }, (_, i) => ({ ...member, nodes: [i, i + 1] })),
  };
}
const delta = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Math.hypot(...Array.from(a, (x, i) => x - b[i]!));
const close = (a: ArrayLike<number>, b: ArrayLike<number>, tolerance = 1e-10) =>
  expect(delta(a, b)).toBeLessThan(tolerance);

it('recovers all six section resultants and the exact cantilever fields in both shear planes', () => {
  const L = 1.7,
    fx = 1,
    fy = -0.012,
    fz = 0.008,
    tx = 0.002,
    ty = -0.004,
    tz = 0.003;
  const beam = createFrame(base(1, L));
  const applied = [fx, fy, fz, tx, ty, tz];
  beam.load.set(applied, 6);
  solveFrame(beam);
  for (const t of [0, 0.27, 0.8, 1]) {
    const s = frameSection(beam, 0, t),
      x = L * t;
    const disp = (f: number, m: number, S: number, EI: number) =>
      f * (x / S + (x * x * (3 * L - x)) / (6 * EI)) + (m * x * x) / (2 * EI);
    const rot = (f: number, m: number, EI: number) => ((f * x * (2 * L - x)) / 2 + m * x) / EI;
    close(s.displacement, [(fx * x) / 800, disp(fy, tz, 8, 2), disp(fz, -ty, 12, 1)]);
    close(s.rotation, [(tx * x) / 1.2, rot(-fz, ty, 1), rot(fy, tz, 2)]);
    close(s.position, [x + s.displacement[0]!, s.displacement[1]!, s.displacement[2]!]);
    close(s.strain, [fx / 800, fy / 8, fz / 12]);
    close(s.curvature, [tx / 1.2, ty - fz * (L - x), (tz + fy * (L - x)) / 2]);
    close(s.force, [fx, fy, fz]);
    close(s.moment, [tx, ty - fz * (L - x), tz + fy * (L - x)]);
    expect(s.shearDensity).toBeCloseTo(0.5 * ((fy * fy) / 8 + (fz * fz) / 12), 12);
  }
  const end = frameForces(beam)[0]!;
  close(end.slice(6), applied);
  const exact = 0.5 * applied.reduce((sum, f, i) => sum + f * beam.displacement[6 + i]!, 0);
  const integrated = [-1, 1].reduce(
    (sum, g) => sum + (L / 2) * frameSection(beam, 0, 0.5 + g / Math.sqrt(12)).elasticDensity,
    0
  );
  expect(integrated).toBeCloseTo(exact, 13);
  expect(frameEnergy(beam).elastic).toBeCloseTo(exact, 13);
});

it('recovers pure bending without spurious shear, self weight and the slender limit', () => {
  const L = 0.73;
  const frame = createFrame(base(1, L));
  frame.load[11] = 0.3;
  solveFrame(frame);
  expect(frameSection(frame, 0, 0.25).shearDensity).toBeLessThan(1e-28);
  expect(frame.displacement[7]).toBeCloseTo((0.3 * L * L) / 4, 12);
  const gravity = createFrame({ ...base(1, L), gravity: [0, -0.02, 0] });
  solveFrame(gravity);
  expect(gravity.reaction[1]).toBeCloseTo(0.02 * L, 13);
  expect(gravity.reaction[5]).toBeCloseTo(0.01 * L * L, 13);
  expect(gravity.displacement[7]).toBeCloseTo(-0.02 * (L ** 4 / 16 + L ** 2 / 16), 12);
  const options = base(1, L);
  const { shearRigidity, ...plain } = options.elements[0]!;
  expect(shearRigidity).toEqual([8, 12]);
  const e = createFrame({ ...options, elements: [plain] });
  const stiff = createFrame({ ...options, elements: [{ ...plain, shearRigidity: [1e16, 1e16] }] });
  e.load[8] = stiff.load[8] = 0.01;
  solveFrame(e);
  solveFrame(stiff);
  close(e.displacement, stiff.displacement, 1e-14);
  expect(frameSection(e, 0, 0.4).strain[2]).toBe(0);
  expect(frameSection(e, 0, 0.4).force[2]).toBeCloseTo(0.01, 13);
});

it('includes rotary inertia and is covariant when the two transverse axes are exchanged', () => {
  const L = 1.1;
  const f = base(1, L);
  const a = createFrame(f);
  const swapped = {
    ...f,
    elements: [
      {
        ...member,
        nodes: [0, 1],
        iy: member.iz,
        iz: member.iy,
        shearRigidity: [12, 8],
        up: [0, 0, 1],
      },
    ],
  };
  const b = createFrame(swapped);
  for (let j = 0; j < 12; j++) {
    close(a.mass[j]!, b.mass[j]!, 1e-13);
    close(a.stiffness[j]!, b.stiffness[j]!, 1e-12);
  }
  const w = [0.3, 0.4, -0.7];
  a.velocity.set([0, 0, 0, ...w, 0, L * w[2]!, -L * w[1]!, ...w]);
  const kinetic =
    0.5 *
    L *
    (0.00375 * w[0]! ** 2 +
      0.00125 * w[1]! ** 2 +
      0.0025 * w[2]! ** 2 +
      ((L * L) / 3) * (w[1]! ** 2 + w[2]! ** 2));
  expect(frameEnergy(a).kinetic).toBeCloseTo(kinetic, 13);
  const s = createSpatialBeam(f),
    r = createSpatialBeam(swapped);
  close(s.mass, r.mass);
  for (const state of [s, r]) {
    state.displacement.set([0.01, 0.03, -0.02], 3);
    state.rotation.set(axis([0, 0.6, 0.8], 0.14), 4);
  }
  close(spatialBeamResponse(s).internal, spatialBeamResponse(r).internal, 1e-12);
});

it('converges to continuous Timoshenko frequencies and conserves energy under midpoint integration', () => {
  // Transfer equation y'=theta+Q/S, theta'=M/EI,
  // Q'=-rho*A*w²*y, M'=-rho*I*w²*theta-Q with free-end Q=M=0.
  for (const [direction, hz] of [
    [1, 0.5317939791161123],
    [2, 0.47303883666704094],
  ] as const) {
    function error(n: number) {
      const b = base(n);
      const s = createFrame({
        ...b,
        nodes: b.nodes.map((p, i) => ({
          ...p,
          fixed: fixed.map((_, k) => !i || (k !== direction && k !== 6 - direction)),
        })),
      });
      const mode = frameModes(s)[0]!;
      if (n === 4) {
        s.velocity.set(mode.shape);
        for (let i = 0; i < 10; i++) stepFrame(s, 0.02);
        const { kinetic, elastic } = frameEnergy(s);
        expect(kinetic + elastic).toBeCloseTo(0.5, 9);
      }
      return Math.abs(mode.frequency / hz - 1);
    }
    const one = error(1),
      four = error(4),
      eight = error(8);
    expect(four).toBeLessThan(one / 5);
    expect(eight).toBeLessThan(four / 2);
    expect(eight).toBeLessThan(0.002);
  }
});

it('recovers the rest tangent, finite-rotation section energy and full deformed derivative', () => {
  const options = { ...base(), nodes: [{ position: [1, -2, 0.5] }, { position: [2, -1.5, -0.2] }] };
  const s = createSpatialBeam(options);
  const r = spatialBeamResponse(s);
  const f = createFrame(options);
  for (let i = 0; i < 12; i++) close(r.tangent[i]!, f.stiffness[i]!, 1e-11);
  s.displacement.set([0.09, 0.15, 0.03, -0.04, -0.09, 0.25]);
  s.rotation.set(axis([1, 0, 0], 0.27));
  s.rotation.set(axis([0, 1, 0], -0.38), 4);
  const before = spatialBeamResponse(s);
  const L = s.elements[0]!.length;
  const integral = [-1, 1].reduce(
    (sum, g) => sum + (L / 2) * spatialBeamSection(s, 0, 0.5 + g / Math.sqrt(12)).elasticDensity,
    0
  );
  expect(integral).toBeCloseTo(before.elastic, 11);
  for (const i of [0, 1]) {
    const x = [0, 1, 2].map((j) => s.rest[3 * i + j]! + s.displacement[3 * i + j]!);
    close(spatialBeamSection(s, 0, i).position, x);
  }
  const h = 1e-6;
  for (let i = 0; i < 12; i++) {
    const sample = (step: number) => {
      const u = s.displacement.slice(),
        q = s.rotation.slice();
      const k = Math.floor(i / 6),
        d = i % 6;
      if (d < 3) u[3 * k + d]! += step;
      else
        q.set(
          times(
            axis(
              [3, 4, 5].map((j) => Number(j === d)),
              step
            ),
            Array.from(q.slice(4 * k, 4 * k + 4))
          ),
          4 * k
        );
      return spatialBeamResponse(s, u, q);
    };
    const plus = sample(h),
      minus = sample(-h);
    expect((plus.elastic - minus.elastic) / (2 * h)).toBeCloseTo(before.internal[i]!, 6);
    for (let j = 0; j < 12; j++)
      expect((plus.internal[j]! - minus.internal[j]!) / (2 * h)).toBeCloseTo(
        before.tangent[j]![i]!,
        6
      );
  }
});

it('rotates an oblique section inertia with the beam and preserves the local contact-free fields', () => {
  const options = { ...base(), nodes: [{ position: [0, 0, 0] }, { position: [0.36, 0.48, 0.8] }] };
  const s = createSpatialBeam(options);
  expect(Math.hypot(...s.rotaryProducts!)).toBeGreaterThan(0.0001);
  // Spin about reference X follows the rotated cross section at each end.
  const q = axis([0, 0.6, 0.8], 1.75);
  const chord = options.nodes[1]!.position;
  const moved = rotate(q, chord);
  s.displacement.set(
    moved.map((x, i) => x - chord[i]!),
    3
  );
  for (const j of [0, 1]) {
    s.rotation.set(q, 4 * j);
    s.velocity.set(moved, 6 * j + 3);
  }
  const response = spatialBeamResponse(s);
  expect(response.elastic).toBeLessThan(1e-22);
  expect(response.kinetic).toBeCloseTo(0.5 * 0.00375, 13);
  close(
    spatialBeamSection(s, 0, 0.4).position,
    moved.map((x) => 0.4 * x)
  );
});

it('supports dense and sparse spatial statics, unloading, backward Euler and adaptive rollback', () => {
  const b = base(2);
  const a = createSpatialBeam(b),
    s = createSparseSpatialBeam(b);
  for (const m of [a, s]) {
    m.load.set([0, -0.24, 0.12], 12);
    m.localTorque[6] = 0.07;
  }
  solveSpatialBeam(a, { steps: 2 });
  solveSparseSpatialBeam(s, { steps: 2 });
  close(a.displacement, s.displacement, 1e-9);
  close(a.rotation, s.rotation, 1e-9);
  const elastic = spatialBeamResponse(a).elastic;
  expect(elastic).toBeGreaterThan(0);
  expect(sparseSpatialBeamResponse(s).elastic).toBeCloseTo(elastic, 10);
  const state = () => [
    s.displacement,
    s.rotation,
    s.velocity,
    s.previousLoad,
    s.previousTorque,
    s.time,
    s.reaction,
  ];
  for (const m of [s, a]) {
    m.load.fill(0);
    m.localTorque.fill(0);
  }
  const saved = structuredClone(state());
  expect(() => solveSparseSpatialBeam(s, { maxIterations: 1 })).toThrow();
  expect(state()).toEqual(saved);
  expect(() => stepSparseSpatialBeam(s, 0.02, { maxIterations: 1 })).toThrow();
  expect(state()).toEqual(saved);
  stepSpatialBeam(a, 0.002);
  stepSparseSpatialBeam(s, 0.002);
  close(a.displacement, s.displacement, 1e-9);
  close(a.rotation, s.rotation, 1e-9);
  close(a.velocity, s.velocity, 1e-8);
  const r = spatialBeamResponse(a);
  expect(r.kinetic).toBeGreaterThan(0);
  expect(r.kinetic + r.elastic).toBeLessThan(elastic);
  const dynamic = structuredClone(state());
  expect(() => stepAdaptive(s, 0.001, { initialStep: 0.0001, maxAttempts: 1 })).toThrow();
  expect(state()).toEqual(dynamic);
  stepAdaptive(s, 0.00005, { relativeTolerance: 0.05 });
  expect(s.time).toBeCloseTo(0.00205, 12);
  solveSparseSpatialBeam(s, { steps: 2 });
  expect(Math.hypot(...s.displacement)).toBeLessThan(1e-8);
}, 30000);

it('validates shear section fields and loads all three version 1 model types', () => {
  const b = base();
  for (const type of ['frame', 'spatial-beam', 'sparse-spatial-beam'] as const) {
    for (const fmt of ['json', 'yaml'] as const) {
      const m = loadContinuum(serializeContinuum({ version: 1, type, options: b }, fmt), fmt);
      if (m.type !== 'frame' && m.type !== 'spatial-beam' && m.type !== 'sparse-spatial-beam')
        throw Error(m.type);
      expect(m.elements[0]!.transverse!.rigidity).toEqual([8, 12]);
    }
  }
  for (const value of [[], [1], [0, 1], [-1, 2], [1, 2, 3], [Infinity, 2], null, 2]) {
    const e = { ...b.elements[0], shearRigidity: value } as BeamElement;
    const options = { ...b, elements: [e] };
    for (const make of [createFrame, createSpatialBeam, createSparseSpatialBeam])
      expect(() => make(options)).toThrow(/shearRigidity/);
  }
  expect(() => frameSection(createFrame(b), 2, 0.5)).toThrow();
  expect(() => spatialBeamSection(createSpatialBeam(b), 0, 1.001)).toThrow();
});
