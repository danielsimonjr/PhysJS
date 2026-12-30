import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import {
  createFrame,
  frameEnergy,
  solveFrame,
  stepFrame,
  frameSection,
  createSpatialBeam,
  createSparseSpatialBeam,
  spatialBeamInertia,
  spatialBeamResponse,
  spatialBeamRotation,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  stepAdaptive,
  serializeContinuum,
  loadContinuum,
  type BeamElement,
  type BeamSectionProperties,
} from '../src/index';
const error = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Math.hypot(...Array.from(a, (x, i) => x - b[i]!));
const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-11) =>
  expect(error(a, b)).toBeLessThan(tol);
const add = (a: number[], b: number[]) => a.map((x, i) => x + b[i]!);
const scale = (a: number[], s: number) => a.map((x) => s * x);
const cross = (a: number[], b: number[]) =>
  a.map((_, i) => a[(i + 1) % 3]! * b[(i + 2) % 3]! - a[(i + 2) % 3]! * b[(i + 1) % 3]!);
const mv = (A: number[][], v: number[]) =>
  A.map((row) => row.reduce((sum, x, i) => sum + x * v[i]!, 0));

function section(code: number, t: number): BeamSectionProperties {
  const x = code === 4 || code === 5 ? t : 0;
  const a = Number(code >= 3),
    b = code === 5 || code === 6 ? t : 0;
  return {
    young: 1000,
    shear: 400,
    area: 0.8 - 0.4 * x,
    density: 1.25,
    iy: 0.001 - 0.0006 * x,
    iz: 0.002 - 0.00135 * x,
    torsion: (1.2 - 0.55 * x) / 400,
    shearRigidity: [8 - 4 * x, 12 - 6 * x],
    massCenter: [
      code === 7 || code === 10
        ? -0.03
        : code === 8
          ? 0
          : 0.03 * (a + (code === 1 ? 1 : 0)) - 0.045 * b,
      code === 7 ? 0 : code >= 8 ? 0.02 : -0.02 * (a + (code === 2 ? 1 : 0)) + 0.03 * b,
    ],
  };
}
function model(n = 1, code = 3, L = 1, free = false) {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [(i * L) / n, 0, 0],
      fixed: Array<boolean>(6).fill(i === 0 && !free),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      up: [0, 1, 0],
      ...section(code, i / n),
      endSection: section(code, (i + 1) / n),
    })),
  };
}
const g = [0.5, -2, 1];

it('integrates moving first and second mass moments and the exact support wrench of a taper', () => {
  const opts = model(1, 5);
  const f = createFrame({ ...opts, gravity: g });
  solveFrame(f);
  const first = [1 / 3, 0.0075, -0.005];
  close(f.reaction.slice(0, 6), [...scale(g, -0.75), ...scale(cross(first, g), -1)]);
  const s = createSpatialBeam(opts);
  const a = spatialBeamInertia(s, 0),
    b = spatialBeamInertia(s, 1);
  close(add(scale(a.offset, 5 / 12), scale(b.offset, 1 / 3)), [0, first[1]!, first[2]!]);
  // Rigid translation and spin about X give a polynomial kinetic-energy
  // density. The rotary inertia about the mass center is Jyy + Jzz.
  const v = [0.4, 0.15, -0.2],
    w = [3, 0, 0];
  const integrated = [0, 0.5, 1].reduce((sum, t, i) => {
    const r = [0, 0.03 - 0.045 * t, -0.02 + 0.03 * t];
    const u = add(v, cross(w, r));
    const density = (1 - 0.5 * t) * Math.hypot(...u) ** 2 + 9 * (0.00375 - 0.0024375 * t);
    return sum + ((i === 1 ? 4 : 1) * density) / 12;
  }, 0);
  f.velocity.set([...v, ...w, ...v, ...w]);
  s.velocity.set(f.velocity);
  expect(frameEnergy(f).kinetic).toBeCloseTo(integrated, 12);
  expect(spatialBeamResponse(s).kinetic).toBeCloseTo(integrated, 12);
});

it('assembles and rotates an oblique tensor with independent centroidal inertias and a point mass', () => {
  const opts = model();
  const element = {
    ...opts.elements[0]!,
    up: [0, 0, 1],
    massInertia: [0.003, 0.007],
    endSection: {},
  };
  const beam = createSpatialBeam({
    nodes: [{ position: [0, 0, 0], mass: 0.15, inertia: 0.0003 }, { position: [0, 1, 0] }],
    elements: [element],
  });
  const q = axis([0, 0.6, 0.8], 0.82);
  beam.rotation.set(q);
  const v = [0.15, -0.09, 0.23],
    w = [1.1, -0.7, 0.3];
  beam.velocity.set([...v, ...w]);
  const inertia = spatialBeamInertia(beam, 0);
  const r = rotate(q, [-0.02, 0, 0.03]);
  close(inertia.offset, scale(r, 0.5 / 0.65));
  const p = add(scale(v, 0.65), scale(cross(w, r), 0.5));
  const spin = scale(w, 0.0003);
  for (const [k, d] of [
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 0],
  ].entries()) {
    const a = rotate(q, d);
    const dot = w.reduce((s, x, i) => s + x * a[i]!, 0);
    for (let j = 0; j < 3; j++) spin[j]! += 0.5 * [0.01, 0.003, 0.007][k]! * dot * a[j]!;
  }
  const angular = add(spin, cross(r, scale(add(v, cross(w, r)), 0.5)));
  close(inertia.linearMomentum, p);
  close(inertia.angularMomentum, angular);
  close(inertia.spin, add(angular, scale(cross(inertia.offset, p), -1)));
  close(mv(inertia.matrix, [...v, ...w]), [...p, ...angular]);
  expect(inertia.kinetic).toBeCloseTo(spatialBeamResponse(beam).kinetic, 12);
});

it('supports prismatic Rayleigh beams and independently validates both sectional mass properties', () => {
  const { shearRigidity, ...member } = section(3, 0);
  expect(shearRigidity).toEqual([8, 12]);
  const opts = { nodes: model().nodes, elements: [{ nodes: [0, 1], up: [0, 1, 0], ...member }] };
  const f = createFrame(opts);
  f.load[7] = -0.01;
  solveFrame(f);
  expect(f.displacement[7]).toBeCloseTo(-0.01 / 6, 12);
  expect(frameSection(f, 0, 0.5).shearDensity).toBe(0);
  close(spatialBeamInertia(createSpatialBeam(opts), 1).offset, [0, 0.03, -0.02]);
  const b = model(1, 5);
  for (const type of ['frame', 'spatial-beam', 'sparse-spatial-beam'] as const)
    for (const fmt of ['json', 'yaml'] as const) {
      const m = loadContinuum(serializeContinuum({ version: 1, type, options: b }, fmt), fmt);
      if (m.type !== 'frame' && m.type !== 'spatial-beam' && m.type !== 'sparse-spatial-beam')
        throw Error(m.type);
      close(m.elements[0]!.profile!.end.massCenter, [-0.015, 0.01]);
    }
  for (const data of [
    { massCenter: 0 },
    { massCenter: [1] },
    { massCenter: [Infinity, 1] },
    { massInertia: [-1, 1] },
    { massInertia: [1, 0] },
    { endSection: { massInertia: [1, 2, 3] } },
  ]) {
    const e = { ...b.elements[0], ...data } as BeamElement;
    for (const make of [createFrame, createSpatialBeam, createSparseSpatialBeam])
      expect(() => make({ ...b, elements: [e] })).toThrow();
  }
  expect(() => spatialBeamInertia(createSpatialBeam(b), 2)).toThrow();
});

it('tracks the moment of gravity through finite motion and commits gravity only after convergence', () => {
  const opts = { ...model(2, 5), gravity: [0, -0.45, 0.29] };
  const s = createSparseSpatialBeam(opts),
    d = createSpatialBeam(opts);
  solveSparseSpatialBeam(s, { steps: 3 });
  solveSpatialBeam(d, { steps: 3 });
  close(s.displacement, d.displacement, 1e-9);
  let torque = [0, 0, 0];
  for (let a = 0; a < 3; a++) {
    const offset = spatialBeamInertia(s, a).offset;
    const x = offset.map((v, i) => v + s.rest[3 * a + i]! + s.displacement[3 * a + i]!);
    torque = add(torque, cross(x, scale(opts.gravity, s.mass[a * 6]!)));
  }
  close(s.reaction.slice(0, 6), [...scale(opts.gravity, -0.75), ...scale(torque, -1)], 2e-9);
  expect(Math.abs(s.reaction[3]!)).toBeGreaterThan(0.00001);
  const state = () => [
    s.time,
    s.reaction,
    s.displacement,
    s.rotation,
    s.velocity,
    s.eccentric!.previousGravity,
  ];
  s.eccentric!.gravity.fill(0);
  const before = structuredClone(state());
  expect(() => solveSparseSpatialBeam(s, { maxIterations: 1 })).toThrow();
  expect(state()).toEqual(before);
  expect(() => stepAdaptive(s, 0.002, { initialStep: 0.0001, maxAttempts: 1 })).toThrow();
  expect(state()).toEqual(before);
  stepAdaptive(s, 0.0001, { relativeTolerance: 0.05 });
  close(s.eccentric!.previousGravity, [0, 0, 0]);
}, 30000);

it('conserves both momentum equations in a coupled backward Euler pulse, including damping', () => {
  const opts = { ...model(1, 3), damping: 0.7, gravity: g };
  const s = createSparseSpatialBeam(opts),
    d = createSpatialBeam(opts);
  const v = [0.2, 0.03, 0.06, 1.4, -0.3, 0.7],
    F = [0.21, -0.04, 0.31],
    T = [0.004, 0.006, -0.012],
    h = 0.003;
  for (const m of [s, d]) {
    m.rotation.set(axis([0.6, 0.8, 0], 0.04), 4);
    m.velocity.set(v, 6);
    m.load.set([...F, ...T], 6);
  }
  const old = spatialBeamInertia(d, 1);
  const control = { absoluteTolerance: 1e-10, relativeTolerance: 1e-10 };
  stepSpatialBeam(d, h, control);
  stepSparseSpatialBeam(s, h, control);
  close(d.velocity, s.velocity, 1e-9);
  close(d.reaction, s.reaction, 1e-8);
  const after = spatialBeamInertia(d, 1);
  const r = spatialBeamResponse(d).internal;
  const force = F.map((x, i) => x - r[6 + i]!);
  const torque = T.map((x, i) => x - r[9 + i]!);
  const change = (next: number[], prev: number[]) =>
    next.map((x, i) => (x - prev[i]!) / h + opts.damping * x);
  close(change(after.linearMomentum, old.linearMomentum), add(force, scale(g, 0.5)), 1e-8);
  // Gravity acts through the moving centroid, with zero moment there.
  close(change(after.spin, old.spin), add(torque, scale(cross(after.offset, force), -1)), 1e-8);
});

function reference(name: string) {
  return readFileSync(new URL('fixtures/chrono-offset-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
}
it('advects an unloaded eccentric spinning beam at the expected time integration orders', () => {
  const T = 0.02;
  const q = axis([1, 0, 0], 4 * T);
  const r = [0, 0.03, -0.02];
  const u = add(r, scale(rotate(q, r), -1));
  const velocity = cross(rotate(q, r), [4, 0, 0]);
  function drift(n: number, adaptive: boolean) {
    const s = createSpatialBeam(model(1, 3, 1, true));
    for (const i of [0, 6]) s.velocity.set([0, -0.08, -0.12, 4, 0, 0], i);
    const newton = { absoluteTolerance: 1e-11, relativeTolerance: 1e-11 };
    if (adaptive) {
      const report = stepAdaptive(s, T, {
        method: 'sdirk2',
        initialStep: T / n,
        maxStep: T / n,
        displacementTolerance: 0.01,
        velocityTolerance: 0.01,
        newton,
      });
      expect(report.rejected).toBe(0);
    } else stepSpatialBeam(s, T, { steps: n, ...newton });
    const a = spatialBeamInertia(s, 1);
    close(a.linearMomentum, [0, 0, 0], 1e-10);
    close(a.spin, [0.0075, 0, 0]);
    close(s.velocity.slice(6), [...velocity, 4, 0, 0], 1e-10);
    expect(spatialBeamResponse(s).kinetic).toBeCloseTo(0.03, 11);
    return error(s.displacement.slice(3), u);
  }
  const be = drift(5, false),
    fine = drift(10, false);
  expect(be / fine).toBeCloseTo(2, 3);
  const coarse = drift(2, true),
    refined = drift(4, true);
  expect(coarse / refined).toBeCloseTo(4, 2);
  expect(refined).toBeLessThan(4e-9);
  const native = reference('paths').find(
    (r) => r[1] === 3 && r[2] === 3 && r[4] === 0.002 && r[5] === 10
  )!;
  expect(error(native.slice(12, 15), u)).toBeCloseTo(fine, 7);
}, 30000);

it('checks every Chrono 10 endpoint block, inertia sign and gravity component at both lengths', () => {
  const rows = reference('matrices');
  expect(rows).toHaveLength(44);
  const errors = Array.from({ length: 11 }, () => [0, 0, 0, 0]);
  for (const r of rows) {
    expect(r).toHaveLength(167);
    const code = r[1]!,
      lump = r[2]!,
      b = model(1, code, r[0]!);
    const frame = createFrame({ ...b, gravity: g });
    const s = createSpatialBeam({ ...b, massLumping: 'endpoint' });
    const stats = errors[code]!;
    const blocks = [0, 1].map((i) => spatialBeamInertia(s, i).matrix);
    const weight = blocks.flatMap((M) => mv(M, [...g, 0, 0, 0]));
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 12; j++) {
        const M = lump
          ? Math.floor(i / 6) === Math.floor(j / 6)
            ? blocks[Math.floor(i / 6)]![i % 6]![j % 6]!
            : 0
          : frame.mass[i]![j]!;
        stats[lump] = Math.max(stats[lump]!, Math.abs(M - r[11 + 12 * i + j]!));
      }
      stats[2 + lump] = Math.max(
        stats[2 + lump]!,
        Math.abs((lump ? weight[i]! : frame.load[i]!) - r[155 + i]!)
      );
    }
  }
  for (const [i, e] of errors.entries()) {
    expect(e[1]).toBeLessThan(1e-14);
    expect(e[3]).toBeLessThan(1e-14);
    if ([0, 1, 8, 9].includes(i)) expect(Math.max(...e)).toBeLessThan(1e-13);
  }
  // A negative transverse first moment is sign-sensitive in the native
  // averaged section. The physical consistent mass is reflection invariant.
  expect(errors[2]![0]).toBeCloseTo(1 / 300, 12);
  expect(errors[7]![2]).toBeCloseTo(0.005, 12);
  for (const [negative, positive, reflect] of [
    [2, 8, [1, 1, -1, -1, -1, 1]],
    [7, 1, [1, -1, 1, -1, 1, -1]],
  ] as const) {
    const a = createFrame(model(1, negative)),
      b = createFrame(model(1, positive));
    for (const [i, row] of a.mass.entries())
      close(
        row.map((x, j) => x * reflect[i % 6]! * reflect[j % 6]!),
        b.mass[i]!,
        1e-12
      );
  }
}, 30000);

it('checks the combined force release and the consistent frame against native traces', () => {
  const rows = reference('paths');
  expect(rows).toHaveLength(272);
  for (const rotate of [0, 1]) {
    const block = rows.filter(
      (r) => r[0] === 1 && r[1] === 3 && r[2] === (rotate ? 2 : 0) && r[3] === rotate
    );
    expect(block).toHaveLength(4);
    const d = createSpatialBeam({ ...model(), massLumping: 'endpoint' }),
      f = createFrame(model());
    let last = 0;
    for (const row of block) {
      const h = row[4]!,
        count = row[5]! - last;
      last = row[5]!;
      const m = rotate ? d : f;
      m.load.set(row.slice(6, 12), 6);
      if (rotate)
        stepSpatialBeam(d, h * count, {
          steps: count,
          absoluteTolerance: 1e-11,
          relativeTolerance: 1e-11,
        });
      else for (let i = 0; i < count; i++) stepFrame(f, h, 'backward-euler');
      const u = rotate
        ? [...d.displacement.slice(-3), ...spatialBeamRotation(d, 1)]
        : f.displacement.slice(-6);
      close(u, row.slice(12, 18), rotate ? 2e-8 : 3e-10);
      close(m.velocity.slice(-6), row.slice(18), rotate ? 3e-6 : 3e-8);
    }
  }
}, 30000);
