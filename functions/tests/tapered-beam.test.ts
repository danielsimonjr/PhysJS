import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as times,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import {
  createFrame,
  solveFrame,
  frameSection,
  frameEnergy,
  frameModes,
  stepFrame,
  createSpatialBeam,
  createSparseSpatialBeam,
  spatialBeamResponse,
  spatialBeamSection,
  spatialBeamRotation,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  type BeamSectionProperties,
  type BeamElement,
} from '../src/index';

function station(code: number, t: number): BeamSectionProperties {
  if (code >= 5) code -= 3;
  const x = code === 1 || code >= 3 ? t : 0;
  const a = Number(code >= 2),
    b = code === 4 ? t : 0;
  return {
    young: 1000,
    shear: 400,
    area: 0.8 - 0.4 * x,
    density: 1.25,
    iy: 0.001 - 0.0006 * x,
    iz: 0.002 - 0.00135 * x,
    torsion: (1.2 - 0.55 * x) / 400,
    shearRigidity: [8 - 4 * x, 12 - 6 * x],
    elasticCenter: [0.012 * a - 0.02 * b, -0.018 * a + 0.027 * b],
    shearCenter: [-0.01 * a + 0.03 * b, 0.02 * a - 0.035 * b],
  };
}
function model(n = 1, code = 4, L = 1) {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [(i * L) / n, 0, 0],
      fixed: Array<boolean>(6).fill(i === 0),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      up: [0, 1, 0],
      ...station(code, i / n),
      endSection: station(code, (i + 1) / n),
    })),
  };
}
const delta = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Math.hypot(...Array.from(a, (x, i) => x - b[i]!));
const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-11) =>
  expect(delta(a, b)).toBeLessThan(tol);

it('integrates the analytical logarithmic axial and torsional fields for each taper direction', () => {
  for (const ratio of [1, 1 + 1e-10, 0.5, 2, 0.01, 100]) {
    const L = 0.8,
      base = model(1, 0, L),
      e = base.elements[0]!;
    // Change both material and geometry; only the resultant products vary linearly.
    const m = createFrame({
      ...base,
      elements: [
        {
          ...e,
          endSection: { young: 2000, area: 0.4 * ratio, shear: 200, torsion: 0.006 * ratio },
        },
      ],
    });
    m.load.set([1, 0, 0, 0.02, 0, 0], 6);
    solveFrame(m);
    for (const t of [0, 0.15, 0.5, 0.97, 1]) {
      const integral = ratio === 1 ? t : Math.log1p(t * (ratio - 1)) / (ratio - 1);
      const s = frameSection(m, 0, t);
      const f = 1 + t * (ratio - 1);
      close(s.displacement, [(L * integral) / 800, 0, 0]);
      close(s.rotation, [(0.02 * L * integral) / 1.2, 0, 0]);
      close(s.strain, [1 / (800 * f), 0, 0]);
      close(s.curvature, [0.02 / (1.2 * f), 0, 0]);
    }
  }
});

it('uses independent elastic and shear center lever arms and work-conjugate line strains', () => {
  const f = createFrame(model(1, 2));
  f.load[6] = 1;
  solveFrame(f);
  close(f.displacement.slice(6), [
    1 / 800 + 0.018 ** 2 + 0.012 ** 2 / 2,
    0.003,
    -0.009,
    0,
    0.018,
    0.006,
  ]);
  // Force through the elastic center suppresses both bending curvatures.
  f.load.set([1, 0, 0, 0, -0.018, -0.012], 6);
  solveFrame(f);
  close(f.displacement.slice(6), [1 / 800, 0, 0, 0, 0, 0]);
  // Force through the shear center suppresses twist.
  f.load.set([0, 0.03, -0.04, 0.01 * 0.04 - 0.02 * 0.03, 0, 0], 6);
  solveFrame(f);
  expect(f.displacement[9]).toBeCloseTo(0, 13);
  const q = createFrame(model());
  const load = [0.53, -0.27, 0.13, 0.011, -0.014, 0.015];
  q.load.set(load, 6);
  solveFrame(q);
  for (const t of [0.2, 0.5, 0.91]) {
    const a = frameSection(q, 0, t),
      h = 1e-6;
    const plus = frameSection(q, 0, t + h),
      minus = frameSection(q, 0, t - h);
    const d = plus.displacement.map((v, i) => (v - minus.displacement[i]!) / (2 * h));
    close(a.strain, [d[0]!, d[1]! - a.rotation[2]!, d[2]! + a.rotation[1]!], 1e-9);
    close(
      a.curvature,
      plus.rotation.map((v, i) => (v - minus.rotation[i]!) / (2 * h)),
      1e-9
    );
    close(a.force, load.slice(0, 3));
    close(a.moment, [0.011, -0.014 - 0.13 * (1 - t), 0.015 - 0.27 * (1 - t)]);
    const strain = [...a.strain, ...a.curvature];
    const density = [...a.force, ...a.moment].reduce((v, x, i) => v + 0.5 * x * strain[i]!, 0);
    expect(a.elasticDensity).toBeCloseTo(density, 12);
    expect(a.shearDensity).toBeCloseTo(
      0.5 * (0.27 ** 2 / (8 - 4 * t) + 0.13 ** 2 / (12 - 6 * t)),
      12
    );
  }
  // For affine properties and no intermediate loads a split leaves the fields unchanged.
  const finer = createFrame(model(4));
  finer.load.set(load, 24);
  solveFrame(finer);
  close(finer.displacement.slice(-6), q.displacement.slice(-6));
  for (let j = 1; j <= 4; j++) {
    const a = frameSection(q, 0, j / 4);
    close(finer.displacement.slice(j * 6, j * 6 + 6), [...a.displacement, ...a.rotation]);
  }
});

it('preserves mass and first moment, integrates logarithmic inertia and converges to the axial mode', () => {
  const g = [0, -1, 0],
    m = createFrame({ ...model(), gravity: g });
  solveFrame(m);
  expect(m.reaction[1]).toBeCloseTo(0.75, 12);
  expect(m.reaction[5]).toBeCloseTo(1 / 3, 12);
  const s = createSpatialBeam({ ...model(), gravity: g });
  close([s.mass[0]!, s.mass[6]!, s.load[7]!], [5 / 12, 1 / 3, -1 / 3]);
  const ep = createSparseSpatialBeam({ ...model(), gravity: g, massLumping: 'endpoint' });
  close([ep.mass[0]!, ep.mass[6]!, ep.load[7]!], [0.5, 0.25, -0.25]);
  const a = createFrame(model(1, 1));
  expect(a.mass[6]![6]).toBeCloseTo(0.375 / Math.LN2 ** 2 - 0.25 / Math.LN2 - 0.25, 11);
  const target = 8.07588644459012;
  const error = (n: number) => {
    const b = model(n, 1);
    const m = createFrame({
      ...b,
      nodes: b.nodes.map((p, i) => ({ ...p, fixed: [!i, true, true, true, true, true] })),
    });
    const mode = frameModes(m)[0]!;
    if (n === 4) {
      m.velocity.set(mode.shape);
      for (let j = 0; j < 8; j++) stepFrame(m, 0.002);
      const e = frameEnergy(m);
      expect(e.elastic + e.kinetic).toBeCloseTo(0.5, 10);
    }
    return Math.abs(mode.frequency / target - 1);
  };
  const coarse = error(2),
    middle = error(4),
    fine = error(8);
  expect(middle).toBeLessThan(coarse / 3);
  expect(fine).toBeLessThan(middle / 3);
  expect(fine).toBeLessThan(0.003);
});

it('retains rigid rotations and differentiates coupled force and moment components on an oblique beam', () => {
  const opts = { ...model(), nodes: [{ position: [0, 0, 0] }, { position: [0.36, 0.48, 0.8] }] };
  const m = createSpatialBeam(opts);
  const q = axis([0.6, 0, 0.8], 1.63),
    x = opts.nodes[1]!.position;
  m.rotation.set([...q, ...q]);
  m.displacement.set(
    rotate(q, x).map((v, i) => v - x[i]!),
    3
  );
  expect(spatialBeamResponse(m).elastic).toBeLessThan(1e-23);
  m.displacement.set([0.02, -0.04, 0.01, 0.01, 0.03, 0.02]);
  m.rotation.set([...axis([0, 1, 0], 0.17), ...axis([1, 0, 0], -0.23)]);
  const r = spatialBeamResponse(m);
  const section = spatialBeamSection(m, 0, 0.37);
  expect(section.moment[0]).toBeCloseTo(r.elements[0]!.torsionMoment, 11);
  expect(section.force[0]).toBeCloseTo(r.elements[0]!.axialForce, 11);
  const h = 1e-6;
  for (let k = 0; k < 12; k++) {
    const sample = (s: number) => {
      const u = m.displacement.slice(),
        w = m.rotation.slice();
      const end = Math.floor(k / 6),
        i = k % 6;
      if (i < 3) u[end * 3 + i]! += s;
      else
        w.set(
          times(
            axis(
              [3, 4, 5].map((j) => Number(j === i)),
              s
            ),
            Array.from(w.slice(4 * end, 4 * end + 4))
          ),
          4 * end
        );
      return spatialBeamResponse(m, u, w);
    };
    const p = sample(h),
      n = sample(-h);
    expect((p.elastic - n.elastic) / (2 * h)).toBeCloseTo(r.internal[k]!, 6);
    for (let i = 0; i < 12; i++)
      expect((p.internal[i]! - n.internal[i]!) / (2 * h)).toBeCloseTo(r.tangent[i]![k]!, 6);
  }
});

it('solves spatial static and transient load changes in dense and sparse models with rollback', () => {
  const opts = model(2);
  const d = createSpatialBeam(opts),
    s = createSparseSpatialBeam(opts);
  for (const b of [d, s]) b.load.set([0.25, -0.4, 0.32], 12);
  solveSpatialBeam(d, { steps: 3 });
  solveSparseSpatialBeam(s, { steps: 3 });
  close(s.displacement, d.displacement, 1e-9);
  close(s.rotation, d.rotation, 1e-9);
  for (const b of [d, s]) b.load.fill(0);
  const snapshot = () => [
    s.time,
    s.displacement,
    s.rotation,
    s.velocity,
    s.reaction,
    s.previousLoad,
  ];
  const before = structuredClone(snapshot());
  expect(() => stepSparseSpatialBeam(s, 0.015, { maxIterations: 1 })).toThrow();
  expect(snapshot()).toEqual(before);
  stepSparseSpatialBeam(s, 0.002);
  stepSpatialBeam(d, 0.002);
  close(s.velocity, d.velocity, 1e-8);
  const after = structuredClone(snapshot());
  expect(() => stepAdaptive(s, 0.002, { initialStep: 0.0002, maxAttempts: 1 })).toThrow();
  expect(snapshot()).toEqual(after);
  stepAdaptive(s, 0.00005, { relativeTolerance: 0.05 });
  expect(s.time).toBeCloseTo(0.00205, 12);
}, 30000);

it('loads partial overrides from JSON and YAML and rejects unsupported sections', () => {
  const b = model(1, 2),
    e = { ...b.elements[0]!, endSection: { iy: 0.0005 } };
  const options = { ...b, elements: [e] };
  for (const type of ['frame', 'spatial-beam', 'sparse-spatial-beam'] as const)
    for (const format of ['json', 'yaml'] as const) {
      const source = { ...options, ...(type !== 'frame' && { massLumping: 'endpoint' as const }) };
      const m = loadContinuum(
        serializeContinuum({ version: 1, type, options: source }, format),
        format
      );
      if (m.type !== 'frame' && m.type !== 'spatial-beam' && m.type !== 'sparse-spatial-beam')
        throw Error(m.type);
      const p = m.elements[0]!.profile!;
      close(p.end.rigidity, [800, 8, 12, 1.2, 0.5, 2]);
      close(p.end.centers, p.start.centers);
      if (m.type !== 'frame') expect(m.mass[10]).toBeCloseTo(0.5 * 0.0005 * 1.25, 12);
    }
  for (const data of [
    { shearRigidity: undefined },
    { endSection: null },
    { endSection: { nodes: [1, 0] } },
    { endSection: { young: -1, area: -1 } },
    { endSection: { shearRigidity: [0, 2] } },
    { elasticCenter: [1] },
    { shearCenter: [0, Infinity] },
    { endSection: { elasticCenter: [1, 2, 3] } },
    { endSection: { massCenter: [1, 2, 3] } },
  ]) {
    const elements = [{ ...e, ...data } as BeamElement];
    for (const make of [createFrame, createSpatialBeam, createSparseSpatialBeam])
      expect(() => make({ ...b, elements })).toThrow();
  }
  expect(() => createSpatialBeam({ ...options, massLumping: 'bad' as 'linear' })).toThrow(
    /massLumping/
  );
  expect(() => frameSection(createFrame(b), 0, 1.5)).toThrow();
  expect(() => spatialBeamSection(createSpatialBeam(b), 0, -0.1)).toThrow();
});

function fixture(kind: string) {
  return readFileSync(new URL('fixtures/chrono-taper-' + kind + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
}
it('checks native matrices for the physical center convention, rest tangent and both mass rules', () => {
  const data = fixture('matrices');
  expect(data).toHaveLength(32);
  let uniform = 0,
    direct = 0,
    shifted = 0,
    rest = 0,
    consistent = 0,
    endpoint = 0,
    linear = 0;
  for (const row of data) {
    expect(row).toHaveLength(296);
    const code = row[1]!,
      b = model(1, code, row[0]!);
    const f = createFrame(b),
      s = createSpatialBeam(b);
    const tangent = spatialBeamResponse(s).tangent;
    const ep = createSpatialBeam({ ...b, massLumping: 'endpoint' });
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        const p = 12 * i + j,
          k = f.stiffness[i]![j]!,
          err = Math.abs(k - row[8 + p]!);
        rest = Math.max(rest, Math.abs(k - tangent[i]![j]!));
        if (code === 0) uniform = Math.max(uniform, err);
        if (code === 2) direct = Math.max(direct, err);
        if (code === 5) shifted = Math.max(shifted, err);
        const m = row[152 + p]!;
        if (row[2]) {
          endpoint = Math.max(endpoint, Math.abs((i === j ? ep.mass[i]! : 0) - m));
          linear = Math.max(linear, Math.abs((i === j ? s.mass[i]! : 0) - m));
        } else if (!code) consistent = Math.max(consistent, Math.abs(m - f.mass[i]![j]!));
      }
  }
  expect(rest).toBeLessThan(1e-11);
  expect(uniform).toBeLessThan(1e-11);
  expect(direct).toBeCloseTo(0.564244897959, 10);
  expect(shifted).toBeLessThan(1e-11);
  expect(consistent).toBeLessThan(1e-13);
  expect(endpoint).toBeLessThan(1e-13);
  expect(linear).toBeCloseTo(1 / 12, 12);
}, 30000);

it('checks the native static mesh sequence and both offset inputs under all three small loads', () => {
  const rows = fixture('paths');
  expect(rows).toHaveLength(432);
  for (const code of [1, 6]) {
    let previous = Infinity;
    const f = createFrame(model(1, code));
    for (const n of [1, 2, 4, 8, 16, 32]) {
      const block = rows.filter((r) => r[0] === n && r[1] === code && r[2]! < 3);
      expect(block).toHaveLength(3);
      let error = 0;
      for (const r of block) {
        f.load.set(r.slice(6, 12), 6);
        solveFrame(f);
        error = Math.max(error, delta(f.displacement.slice(6), r.slice(12, 18)));
      }
      expect(error).toBeLessThan(previous * 0.4);
      previous = error;
    }
    expect(previous).toBeLessThan(3e-6);
  }
  for (const r of rows.filter((r) => r[0] === 1 && r[1] === 5 && r[2]! < 3)) {
    const f = createFrame(model(1, 5));
    f.load.set(r.slice(6, 12), 6);
    solveFrame(f);
    close(f.displacement.slice(6), r.slice(12, 18));
  }
  const raw = rows.find((r) => r[0] === 1 && r[1] === 2 && r[2] === 1)!;
  const shifted = rows.find((r) => r[0] === 1 && r[1] === 5 && r[2] === 1)!;
  expect(raw[15]!).toBeCloseTo((-0.01 * 0.002) / 1.2, 13);
  expect(shifted[15]!).toBeCloseTo((-0.01 * 0.02) / 1.2, 13);
});

it('checks a refined nonlinear cantilever and an endpoint-inertia pulse against Chrono', () => {
  const rows = fixture('paths');
  const r = rows.find((r) => r[0] === 4 && r[1] === 1 && r[2] === 3)!;
  const m = createSpatialBeam(model(4, 1));
  m.load.set(r.slice(6, 12), 24);
  solveSpatialBeam(m, { steps: 4 });
  expect(delta(m.displacement.slice(-3), r.slice(12, 15))).toBeLessThan(0.005);
  expect(delta(spatialBeamRotation(m, 4), r.slice(15, 18))).toBeLessThan(0.005);
  const pulse = rows.find((r) => r[0] === 1 && r[1] === 1 && r[3] === 1 && r[5] === 1)!;
  const error = (massLumping: 'linear' | 'endpoint') => {
    const b = createSparseSpatialBeam({ ...model(1, 1), massLumping });
    b.load.set(pulse.slice(6, 12), 6);
    stepSparseSpatialBeam(b, pulse[4]!);
    return delta(b.displacement.slice(-3), pulse.slice(12, 15));
  };
  expect(error('linear')).toBeGreaterThan(9e-6);
  expect(error('endpoint')).toBeLessThan(1e-8);
}, 30000);
