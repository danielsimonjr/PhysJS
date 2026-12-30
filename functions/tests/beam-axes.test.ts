import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createFrame,
  frameEnergy,
  solveFrame,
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

function station(code: number, t: number): BeamSectionProperties {
  const x = code >= 11 && code <= 13 ? t : 0;
  const elasticAngle =
    code === 1 || code === 5
      ? 0.4
      : code === 2
        ? -0.4
        : code >= 6 && code <= 8
          ? -0.4
          : code >= 11
            ? 0.4 - 0.8 * t
            : 0;
  const massAngle =
    code === 3
      ? 0.35
      : code === 4
        ? -0.35
        : code === 5
          ? 0.4
          : code >= 6 && code <= 8
            ? 0.35
            : code >= 11
              ? -0.35 + 0.7 * t
              : 0;
  const massProduct =
    code === 9 ? 0.00037 : code === 10 ? -0.00037 : code === 12 ? 0.00037 - 0.0005 * t : 0;
  const my = code === 7 || code === 12 ? 0.03 : code === 8 ? -0.03 : 0;
  const mz = code === 7 ? 0.02 : code === 8 || code === 12 ? -0.02 : 0;
  return {
    young: 1000,
    shear: 400,
    area: 0.8 - 0.4 * x,
    density: 1.25,
    iy: 0.001 - 0.0006 * x,
    iz: 0.002 - 0.00135 * x,
    torsion: (1.2 - 0.55 * x) / 400,
    shearRigidity: [8 - 4 * x, 12 - 6 * x],
    massCenter: [my, mz],
    elasticAngle,
    massAngle,
    massProduct,
  };
}
function model(n = 1, code = 0, L = 1, section = (x: number) => station(code, x)) {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [(i * L) / n, 0, 0],
      fixed: Array<boolean>(6).fill(i === 0),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      up: [0, 1, 0],
      ...section(i / n),
      endSection: section((i + 1) / n),
    })),
  };
}
const reference = (kind: string) =>
  readFileSync(new URL('./fixtures/chrono-axes-' + kind + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));

it('integrates a half-turn pretwist against closed-form moment, spin and cross-plane displacement fields', () => {
  const P = 0.01;
  const section = (t: number) => ({
    ...station(0, t),
    elasticAngle: Math.PI * t,
    massAngle: Math.PI * t,
  });
  const opts = model(1, 0, 1, section);
  const f = createFrame(opts);
  f.load[10] = P;
  solveFrame(f);
  // κ_y/P=3/4+cos(2πt)/4, κ_z/P=sin(2πt)/4. All shear strains vanish.
  close(f.displacement.slice(6), [0, P / (8 * Math.PI), (-3 * P) / 8, 0, (3 * P) / 4, 0]);
  expect(frameEnergy(f).elastic).toBeCloseTo((3 * P * P) / 8, 14);
  for (const t of [0, 0.1, 0.25, 0.51, 0.7, 1]) {
    const r = frameSection(f, 0, t),
      w = 2 * Math.PI;
    close(r.curvature, [0, P * (0.75 + 0.25 * Math.cos(w * t)), 0.25 * P * Math.sin(w * t)]);
    close(r.rotation, [
      0,
      P * (0.75 * t + (0.25 * Math.sin(w * t)) / w),
      (0.25 * P * (1 - Math.cos(w * t))) / w,
    ]);
    close(r.strain, [0, 0, 0]);
  }
  // Rigid spin about Y. Jyy varies sinusoidally with mean 0.001875 kg m.
  f.velocity.set([0, 0, 0, 0, 1, 0, 0, 0, -1, 0, 1, 0]);
  expect(frameEnergy(f).kinetic).toBeCloseTo(0.5 * (1 / 3 + 0.001875), 13);
  const s = createSpatialBeam(opts);
  for (const i of [0, 1]) {
    const matrix = spatialBeamInertia(s, i).matrix;
    expect(matrix[4]![5]).toBeCloseTo(((i === 0 ? -1 : 1) * 0.00125) / (4 * Math.PI), 14);
    expect(matrix[4]![4]).toBeCloseTo(0.001875 / 2, 14);
  }
});

it('agrees with a rotated up vector for oblique beams and with equivalent explicit products and offsets', () => {
  const b = model(),
    e = b.elements[0]!;
  const plain = { ...e, endSection: {} };
  const a = 0.51,
    c = Math.cos(a),
    s = Math.sin(a);
  const nodes = [b.nodes[0]!, { position: [0.6, 0.8, 0] }];
  const beam = (up: number[], elasticAngle: number) => ({
    nodes,
    elements: [{ ...plain, elasticAngle, massAngle: elasticAngle, up }],
  });
  const d = beam([0, 0, 1], a),
    r = beam([0.8 * s, -0.6 * s, c], 0);
  const compare = (a: ReturnType<typeof beam>, b: ReturnType<typeof beam>) => {
    const f = createFrame(a),
      g = createFrame(b);
    close(f.stiffness.flat(), g.stiffness.flat(), 1e-10);
    close(f.mass.flat(), g.mass.flat());
    const u = createSpatialBeam(a),
      v = createSpatialBeam(b);
    close(spatialBeamResponse(u).tangent.flat(), spatialBeamResponse(v).tangent.flat(), 1e-10);
    close(spatialBeamInertia(u, 1).matrix.flat(), spatialBeamInertia(v, 1).matrix.flat());
  };
  compare(d, r);
  // Set axes at ±π/4. Transform the shear and bending blocks by +π/4
  // and the centroidal mass block by −π/4. Leave all offsets in member axes.
  const a1 = {
    ...d.elements[0]!,
    elasticAngle: Math.PI / 4,
    massAngle: -Math.PI / 4,
    iyz: 0.0002,
    shearCoupling: 1.5,
    massInertia: [0.002, 0.004],
    massProduct: -0.0003,
    elasticCenter: [0.014, -0.017],
    shearCenter: [-0.016, 0.013],
    massCenter: [0.03, -0.02],
  };
  const a2 = {
    ...a1,
    elasticAngle: 0,
    massAngle: 0,
    iy: 0.0017,
    iz: 0.0013,
    iyz: 0.0005,
    shearRigidity: [8.5, 11.5],
    shearCoupling: -2,
    massInertia: [0.0033, 0.0027],
    massProduct: -0.001,
  };
  compare({ nodes, elements: [a1] }, { nodes, elements: [a2] });
});

it('applies the correct signed bending and shear compliances with either sign of product', () => {
  for (const sign of [-1, 1]) {
    const f = createFrame(
      model(1, 0, 1, (t) => ({ ...station(0, t), iyz: sign * 0.0004, shearCoupling: sign * 2 }))
    );
    f.load.set([0, 1, 0, 0, 1, 0], 6);
    solveFrame(f);
    const r = frameSection(f, 0, 1);
    close(r.strain, [0, 12 / 92, (-sign * 2) / 92]);
    close(r.curvature, [0, 2 / 1.84, (sign * 0.4) / 1.84]);
    expect(r.shearDensity).toBeCloseTo(6 / 92, 13);
    expect(r.elasticDensity).toBeCloseTo(6 / 92 + 1 / 1.84, 13);
  }
});

const coupled = (t: number) => ({
  ...station(12, t),
  iyz: 0.00042 - 0.00061 * t,
  shearCoupling: 8 - 12 * t,
  elasticCenter: [0.014 - 0.03 * t, -0.017 + 0.02 * t],
  shearCenter: [-0.016 + 0.021 * t, 0.013 - 0.009 * t],
});

it('preserves tip work and internal sections under subdivision of varying coupled tensors', () => {
  const a = createFrame(model(1, 0, 1, coupled)),
    b = createFrame(model(4, 0, 1, coupled));
  for (const f of [a, b]) {
    f.load.set([0.32, -0.52, 0.46, 0.09, -0.21, 0.11], f.load.length - 6);
    solveFrame(f);
  }
  close(a.displacement.slice(-6), b.displacement.slice(-6));
  // Independent RK4 integration of the first-order section equations on
  // 4096 intervals, including the kinetic energy of the same nodal field.
  a.velocity.set(a.displacement);
  const energy = frameEnergy(a);
  close(
    [...a.displacement.slice(-6), energy.elastic, energy.kinetic],
    [
      -0.006436654611336546, -0.3111550597907148, 0.40737406230086154, 0.09793746629408454,
      -0.6389465017005704, -0.146188922935707, 0.23702266303729932, 0.021313574458288263,
    ],
    1e-12
  );
  expect(frameEnergy(a).elastic).toBeCloseTo(frameEnergy(b).elastic, 12);
  for (let i = 0; i < 4; i++) {
    const p = frameSection(a, 0, (i + 0.37) / 4),
      q = frameSection(b, i, 0.37);
    for (const key of [
      'displacement',
      'rotation',
      'curvature',
      'strain',
      'moment',
      'force',
    ] as const)
      close(p[key], q[key]);
  }
});

it('supports finite-rotation dense and sparse statics, dynamic unload, rollback and SDIRK2', () => {
  const opts = model(1, 0, 1, coupled),
    d = createSpatialBeam(opts),
    s = createSparseSpatialBeam(opts);
  for (const b of [d, s]) b.load.set([0.12, -0.23, 0.07, 0.011, -0.024, 0.012], 6);
  solveSpatialBeam(d, { steps: 3 });
  solveSparseSpatialBeam(s, { steps: 3 });
  close(s.displacement, d.displacement, 1e-9);
  close(s.rotation, d.rotation, 1e-9);
  for (const b of [d, s]) b.load.fill(0);
  const before = structuredClone([
    s.time,
    s.displacement,
    s.rotation,
    s.velocity,
    s.reaction,
    s.previousLoad,
  ]);
  expect(() => stepSparseSpatialBeam(s, 0.02, { maxIterations: 1 })).toThrow();
  expect([s.time, s.displacement, s.rotation, s.velocity, s.reaction, s.previousLoad]).toEqual(
    before
  );
  stepSpatialBeam(d, 0.002);
  stepSparseSpatialBeam(s, 0.002);
  for (const b of [d, s]) stepAdaptive(b, 0.0001, { method: 'sdirk2', relativeTolerance: 0.05 });
  close(s.velocity, d.velocity, 1e-8);
  close(s.rotation, d.rotation, 1e-9);
  close(spatialBeamInertia(s, 1).spin, spatialBeamInertia(d, 1).spin);
}, 30000);

it('uses physical mass defaults for a shear-rigid section with rotated inertia axes', () => {
  const b = model();
  const e = {
    nodes: [0, 1],
    up: [0, 1, 0],
    young: 1000,
    shear: 400,
    density: 1.25,
    area: 0.8,
    iy: 0.001,
    iz: 0.002,
    iyz: -0.0004,
    torsion: 0.003,
    elasticAngle: 0.43,
  };
  const implicit = createFrame({ ...b, elements: [e] });
  const full = { ...e, massAngle: 0.43, massProduct: -0.0005, massInertia: [0.00125, 0.0025] };
  const explicit = createFrame({ ...b, elements: [full] });
  close(implicit.mass.flat(), explicit.mass.flat());
  const overrides = createFrame({ ...b, elements: [{ ...e, massInertia: full.massInertia }] });
  expect(overrides.elements[0]!.profile!.end.massProduct).toBe(0);
  expect(error(implicit.mass.flat(), overrides.mass.flat())).toBeGreaterThan(0.0001);
});

it('retains section definitions through JSON and YAML and validates every tensor before assembly', () => {
  const opts = model(1, 0, 1, coupled);
  for (const type of ['frame', 'spatial-beam', 'sparse-spatial-beam'] as const)
    for (const fmt of ['json', 'yaml'] as const) {
      const m = loadContinuum(serializeContinuum({ version: 1, type, options: opts }, fmt), fmt);
      if (m.type !== 'frame' && m.type !== 'spatial-beam' && m.type !== 'sparse-spatial-beam')
        throw Error(m.type);
      const p = m.elements[0]!.profile!;
      close(
        [p.end.massAngle, p.start.elasticAngle, p.end.massProduct, ...p.start.coupling],
        [0.35, 0.4, -0.00013, 8, -0.42]
      );
    }
  const e = opts.elements[0]!;
  for (const data of [
    { elasticAngle: NaN },
    { endSection: { massAngle: Infinity } },
    { massProduct: -0.002 },
    { iyz: Math.sqrt(0.001 * 0.002) },
    { endSection: { shearCoupling: -Math.sqrt(8 * 12) } },
    { shearCoupling: NaN },
    { endSection: { elasticAngle: 7 } },
    { endSection: { massAngle: -7 } },
    { shearRigidity: undefined, endSection: undefined },
  ]) {
    const invalid = { ...opts, elements: [{ ...e, ...data } as BeamElement] };
    expect(() => createFrame(invalid)).toThrow();
    expect(() => createSparseSpatialBeam(invalid)).toThrow();
  }
});

it('matches Chrono 10 uniform stiffness and all endpoint masses including signed rotations and offsets', () => {
  const rows = reference('matrices');
  expect(rows).toHaveLength(64);
  for (const row of rows) {
    const code = row[1]!,
      L = row[0]!;
    expect(row).toHaveLength(298);
    if (!row[2]) continue;
    const options = model(1, code, L);
    const f = createFrame(options),
      s = createSpatialBeam({ ...options, massLumping: 'endpoint' });
    const inertia = [0, 1].map((i) => spatialBeamInertia(s, i).matrix);
    const K = f.stiffness;
    close(K.flat(), spatialBeamResponse(s).tangent.flat());
    if (code <= 10) close(K.flat(), row.slice(10, 154), 1e-12);
    for (let i = 0; i < 12; i++) {
      const values = Array.from({ length: 12 }, (_, j) =>
        Math.floor(i / 6) === Math.floor(j / 6) ? inertia[Math.floor(i / 6)]![i % 6]![j % 6]! : 0
      );
      close(values, row.slice(154 + 12 * i, 166 + 12 * i), 1e-14);
    }
    if (code === 14 && L === 1) {
      // Native endpoint rotations yield a residual for uniform translation.
      // Preserve all six rigid modes even with differing material axes.
      expect(Math.hypot(...K.map((_, i) => row[11 + i * 12]! + row[17 + i * 12]!))).toBeGreaterThan(
        7
      );
      for (let k = 0; k < 6; k++)
        close(
          K.map((v) => v[k]! + v[k + 6]! + (k === 5 ? v[7]! : k === 4 ? -v[8]! : 0)),
          Array<number>(12).fill(0)
        );
    }
  }
  // Native signed products in the averaged section behave asymmetrically.
  expect(rows.find((r) => r[1] === 9)![7]).toBeCloseTo(0.00037, 14);
  expect(rows.find((r) => r[1] === 10)![7]).toBeCloseTo(0.000074, 14);
  const a = createFrame(model(1, 9)),
    b = createFrame(model(1, 10));
  const reflect = [1, -1, 1, -1, 1, -1];
  for (const [i, row] of a.mass.entries())
    close(
      row.map((x, j) => x * reflect[i % 6]! * reflect[j % 6]!),
      b.mass[i]!
    );
}, 30000);

it('checks native cross-bending and convergence of piecewise constant axis controls toward smooth twist', () => {
  const rows = reference('paths');
  expect(rows).toHaveLength(387);
  for (const code of [1, 2, 5, 6, 7, 8, 13, 15]) {
    const f = createFrame(model(1, code));
    for (const load of [0, 1]) {
      const r = rows.filter((x) => x[1] === code && x[2] === load);
      f.load.set(r[0]!.slice(6, 12), 6);
      solveFrame(f);
      const err = r.map((v) => error(f.displacement.slice(6), v.slice(12, 18)));
      if (code < 11) expect(Math.max(...err)).toBeLessThan(1e-12);
      else {
        expect(err).toHaveLength(5);
        expect(err[3]! / err[4]!).toBeGreaterThan(3.9);
        expect(err[4]!).toBeLessThan(5e-6);
      }
    }
  }
});

it('checks implicit pulse and release against an independently rotated native mass and stiffness', () => {
  const rows = reference('paths');
  const code = 6;
  const s = createSpatialBeam({ ...model(1, code), massLumping: 'endpoint' });
  let last = 0;
  for (const r of rows.filter((x) => x[0] === 1 && x[1] === code && x[2] === 3 && x[3] === 1)) {
    const steps = r[5]! - last;
    s.load.set(r.slice(6, 12), 6);
    stepSpatialBeam(s, steps * r[4]!, {
      steps,
      absoluteTolerance: 1e-11,
      relativeTolerance: 1e-11,
    });
    close(s.displacement.slice(3), r.slice(12, 15), 1e-11);
    close(spatialBeamRotation(s, 1), r.slice(15, 18), 1e-9);
    close(s.velocity.slice(6, 9), r.slice(18, 21), 1e-9);
    close(s.velocity.slice(9, 12), r.slice(21, 24), 2e-7);
    last = r[5]!;
  }
  expect(last).toBe(10);
}, 30000);
