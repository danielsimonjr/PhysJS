import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  createFrame,
  solveFrame,
  stepFrame,
  fpmShapeFunctions,
  frameEnergy,
  frameSection,
  frameModes,
  createSpatialBeam,
  createSparseSpatialBeam,
  spatialBeamSection,
  spatialBeamInertia,
  spatialBeamCheckpoint,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  loadContinuum,
  serializeContinuum,
  type FpmBeamElement,
  type FpmFrameElement,
  type Frame,
} from '../src/index';

const close = (a: ArrayLike<number>, b: ArrayLike<number>, eps = 2e-11) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (v, i) => Math.abs(v - b[i]!)))).toBeLessThan(eps);
};
const dot = (a: readonly number[], b: ArrayLike<number>) => a.reduce((s, v, i) => s + v * b[i]!, 0);
const apply = (C: readonly (readonly number[])[], u: ArrayLike<number>) => C.map((r) => dot(r, u));
const diagonal = (v: number[]) => v.map((x, i) => v.map((_, j) => (i === j ? x : 0)));

// Reconstruct the two ends of the eccentric, fully coupled Chrono control.
// The line rigidities and line inertias, including first moments, interpolate.
function endpoint(a: number) {
  const C = diagonal([
    800 - 420 * a,
    12 - 7 * a,
    8 + 3 * a,
    2 - 1.3 * a,
    1.2 - 0.55 * a,
    1 + 0.6 * a,
  ]);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < i; j++) {
      const r = (((5 * i + 2 * j) % 6) - 2.5) * 0.042 * (1 - 1.6 * a);
      C[i]![j] = C[j]![i] = r * Math.sqrt(C[i]![i]! * C[j]![j]!);
    }
  const m = 1 - 0.45 * a,
    y = m * (0.014 - 0.02 * a),
    z = m * (-0.017 + 0.03 * a);
  const yy = 0.006 - 0.003 * a,
    zz = 0.01 + 0.004 * a,
    h = 0.001 - 0.0024 * a;
  return {
    rigidityMatrix: C,
    massMatrix: [
      [m, 0, 0, 0, z, -y],
      [0, m, 0, -z, 0, 0],
      [0, 0, m, y, 0, 0],
      [0, -z, y, yy + zz, 0, 0],
      [z, 0, 0, 0, yy, h],
      [-y, 0, 0, 0, h, zz],
    ],
  };
}
function section(t: number) {
  const a = endpoint(0),
    b = endpoint(1);
  const interpolate = (A: number[][], B: number[][]) =>
    A.map((r, i) => r.map((x, j) => (1 - t) * x + t * B[i]![j]!));
  return {
    rigidityMatrix: interpolate(a.rigidityMatrix, b.rigidityMatrix),
    massMatrix: interpolate(a.massMatrix, b.massMatrix),
  };
}
function factors(t: number) {
  const y = 0.017 + 0.012 * t,
    z = 0.032 - 0.018 * t;
  return [0.023 - 0.016 * t, 1.5 * y, 1.5 * z, 0.009 + 0.01 * t, z, y];
}
function model(n = 1, formulation: FpmBeamElement['formulation'] = 'equilibrated') {
  const nodes = Array.from({ length: n + 1 }, (_, i) => ({
    position: [i / n, 0, 0],
    fixed: Array<boolean>(6).fill(!i),
  }));
  const elements = Array.from({ length: n }, (_, i) => ({
    nodes: [i, i + 1],
    up: [0, 1, 0],
    formulation,
    ...section(i / n),
    endSection: section((i + 1) / n),
  }));
  return { nodes, elements };
}
function damped(n = 1, law: FpmBeamElement['formulation'] = 'chrono-10') {
  const { nodes, elements } = model(n, law);
  return {
    nodes,
    elements: elements.map((e, i): FpmFrameElement => ({
      ...e,
      dampingFactors: factors(i / n),
      endDampingFactors: factors((i + 1) / n),
    })),
  };
}
function read(name: string) {
  return readFileSync(new URL('./fixtures/chrono-fpm-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
}

it('matches every entry of the native tapered FPM stiffness, mass, directional damping and interpolation operators', () => {
  const f = createFrame(damped());
  const A = read('matrices')[0]!;
  close(f.stiffness.flat(), A.slice(2, 146));
  close(f.mass.flat(), A.slice(146, 290), 1e-14);
  close(f.dampingMatrix!.flat(), A.slice(290), 1e-13);
  const shapes = read('shapes');
  expect(shapes).toHaveLength(3);
  for (const r of shapes) {
    const { shape, strain } = fpmShapeFunctions(f, 0, r[2]!);
    close(shape.flat(), r.slice(3, 75), 1e-13);
    close(strain.flat(), r.slice(75), 1e-13);
  }
});

it('replays native cantilevers with end force, moment, damped pulse and release at two mesh resolutions', () => {
  const rows = read('paths');
  expect(rows).toHaveLength(14);
  for (const n of [1, 4]) {
    let f: Frame = createFrame(damped(n)),
      previous = 0;
    for (const row of rows.filter((r) => r[0] === n)) {
      const dt = row[3]!,
        step = row[4]!;
      if (step === 1) f = createFrame(damped(n));
      f.load.set(row.slice(5, 11), 6 * n);
      if (!dt) solveFrame(f);
      else for (let i = previous; i < step; i++) stepFrame(f, dt, 'backward-euler');
      previous = step;
      close(f.displacement.slice(-6), row.slice(11, 17), dt ? 2e-10 : 2e-12);
      close(f.velocity.slice(-6), row.slice(17), 2e-8);
    }
  }
}, 30000);

it('solves extension and twist coupling including a logarithmic taper and its section cut', () => {
  const { nodes } = model();
  const C = diagonal([800, 12, 8, 2, 1.2, 1]);
  C[0]![3] = C[3]![0] = 12;
  const q = [1, 0, 0, -0.011, 0, 0];
  const det = 800 * 2 - 12 * 12;
  const strain = [(2 * q[0]! - 12 * q[3]!) / det, 0, 0, (800 * q[3]! - 12 * q[0]!) / det, 0, 0];
  for (const ratio of [1, 0.25, 10]) {
    const e = {
      nodes: [0, 1],
      up: [0, 1, 0],
      rigidityMatrix: C,
      massMatrix: endpoint(0).massMatrix,
      endSection: { rigidityMatrix: C.map((r) => r.map((v) => ratio * v)) },
    };
    const f = createFrame({ nodes, elements: [e] });
    f.load.set(q, 6);
    solveFrame(f);
    for (const t of [0, 0.31, 1]) {
      const s = frameSection(f, 0, t);
      const weight = ratio === 1 ? t : Math.log1p((ratio - 1) * t) / (ratio - 1);
      close(
        [...s.displacement, ...s.rotation],
        strain.map((x) => x * weight)
      );
      close(
        [...s.strain, ...s.curvature],
        strain.map((x) => x / (1 + (ratio - 1) * t))
      );
      close([...s.force, ...s.moment], q);
    }
    expect(frameEnergy(f).elastic).toBeCloseTo(0.5 * dot(q, f.displacement.slice(6)), 13);
  }
}, 30000);

it('satisfies cut equilibrium and derivative compatibility with arbitrary coupling and checks native mesh convergence', () => {
  const constant = [0, -0.01, 0, 0, 0, 0];
  const frame = createFrame(model());
  frame.load.set(constant, 6);
  solveFrame(frame);
  // Independent 2048-panel Simpson integral of the strain field under
  // the prescribed wrench, using direct elimination at each station.
  close(
    frame.displacement.slice(-6),
    [
      -9.624807098639193e-7, -0.004160570514664325, -6.271648790500242e-5, -7.608550425347197e-6,
      0.00011964080504339597, -0.004221988474973809,
    ],
    1e-13
  );
  const sample = (t: number) => frameSection(frame, 0, t);
  const t = 0.382,
    h = 1e-5,
    a = sample(t - h),
    b = sample(t + h),
    s = sample(t);
  close([...s.force, ...s.moment], [0, -0.01, 0, 0, 0, -0.01 * (1 - t)]);
  const qa = [...a.displacement, ...a.rotation],
    qb = [...b.displacement, ...b.rotation];
  const strain = qb.map((v, i) => (v - qa[i]!) / (2 * h));
  strain[1]! -= s.rotation[2]!;
  strain[2]! += s.rotation[1]!;
  close(strain, [...s.strain, ...s.curvature], 1e-10);
  // Peak component differences, measured from the native mesh sequence.
  const errors = [
    0.0006463992700541247, 0.00023752455972291756, 0.00006859669671075222, 0.000017877076596762263,
  ];
  for (const [index, n] of [1, 2, 4, 8].entries()) {
    const f = createFrame(model(n, 'chrono-10'));
    f.load.set(constant, 6 * n);
    solveFrame(f);
    const next = Math.max(
      ...f.displacement.slice(-6).map((v, i) => Math.abs(v - frame.displacement[6 + i]!))
    );
    expect(next).toBeCloseTo(errors[index]!, 12);
  }
}, 30000);

it('accounts for the full damping work and support reactions under implicit midpoint dynamics', () => {
  for (const formulation of ['equilibrated', 'chrono-10'] as const) {
    const f = createFrame({ ...damped(1, formulation), damping: 0.015 });
    f.velocity.set([0.04, -0.03, 0.02, 0.05, -0.01, 0.07], 6);
    const u0 = f.displacement.slice(),
      v0 = f.velocity.slice(),
      dt = 0.004;
    const initial = frameEnergy(f);
    stepFrame(f, dt);
    const final = frameEnergy(f);
    const v = f.velocity.map((x, i) => (x + v0[i]!) * 0.5);
    const a = f.velocity.map((x, i) => (x - v0[i]!) / dt);
    const u = f.displacement.map((x, i) => (x + u0[i]!) * 0.5);
    const d = apply(f.dampingMatrix!, v),
      mv = apply(f.mass, v);
    const viscous = d.map((x, i) => x + 0.015 * mv[i]!);
    const work = dt * dot(viscous, v);
    expect(work).toBeGreaterThan(0);
    expect(final.kinetic + final.elastic + work).toBeCloseTo(initial.kinetic, 13);
    const K = apply(f.stiffness, u),
      inertia = apply(f.mass, a);
    close(
      f.reaction,
      K.map((v, i) => v + inertia[i]! + viscous[i]!)
    );
    expect(frameModes(f)).toHaveLength(6);
  }
}, 30000);

it('conserves rigid motions and first moments for physical line masses and consistent point forces', () => {
  for (const law of ['equilibrated', 'chrono-10'] as const) {
    const f = createFrame(model(1, law));
    const rigid = [3, 2, -1, 0.05, 0.09, -0.13, 3, 1.87, -1.09, 0.05, 0.09, -0.13];
    close(apply(f.stiffness, rigid), Array(12).fill(0));
    const t = 0.61;
    const { shape, strain } = fpmShapeFunctions(f, 0, t);
    close(apply(shape, rigid), [3, 2 - 0.13 * t, -1 - 0.09 * t, 0.05, 0.09, -0.13]);
    close(apply(strain, rigid), Array(6).fill(0));
    const F = [0.2, 0.6, -0.5, 0.1, 0, -0.7];
    const load = rigid.map((_, j) => shape.reduce((sum, row, i) => sum + F[i]! * row[j]!, 0));
    expect(dot(load, rigid)).toBeCloseTo(dot(F, apply(shape, rigid)), 12);
    for (const massLumping of ['linear', 'endpoint'] as const) {
      const beam = createSpatialBeam({ ...model(1, law), massLumping });
      for (const i of [0, 1]) {
        const nodal = spatialBeamInertia(beam, i);
        const M = section(massLumping === 'endpoint' ? i : (i + 1) / 3).massMatrix;
        close(
          nodal.matrix.flat(),
          M.flat().map((x) => x * 0.5)
        );
      }
    }
  }
}, 30000);

it('keeps dense and sparse corotation, checkpoint restart and failed steps consistent', () => {
  for (const formulation of ['equilibrated', 'chrono-10'] as const) {
    const options = model(2, formulation);
    const d = createSpatialBeam(options),
      s = createSparseSpatialBeam(options);
    for (const m of [d, s]) m.load.set([0.21, -0.11, 0.06, 0.012, 0.03, 0.02], 12);
    solveSpatialBeam(d, { steps: 3 });
    solveSparseSpatialBeam(s, { steps: 3 });
    close(d.displacement, s.displacement, 2e-9);
    close(d.rotation, s.rotation, 2e-9);
    const cut = spatialBeamSection(s, 1, 0.4);
    expect(cut.elasticDensity).toBeGreaterThan(0);
    close(cut.moment, spatialBeamSection(d, 1, 0.4).moment, 1e-8);
    const checkpoint = spatialBeamCheckpoint(s);
    const restored = loadContinuum(
      serializeContinuum(
        {
          version: 1,
          type: 'sparse-spatial-beam',
          options: { ...options, checkpoint },
        },
        'yaml'
      ),
      'yaml'
    );
    if (restored.type !== 'sparse-spatial-beam') throw Error(restored.type);
    expect(spatialBeamCheckpoint(restored)).toEqual(checkpoint);
    for (const m of [d, restored]) m.load.fill(0);
    const before = spatialBeamCheckpoint(restored);
    expect(() => stepSparseSpatialBeam(restored, 0.03, { maxIterations: 1 })).toThrow();
    expect(spatialBeamCheckpoint(restored)).toEqual(before);
    stepSpatialBeam(d, 0.001);
    stepSparseSpatialBeam(restored, 0.001);
    close(restored.velocity, d.velocity, 2e-8);
    const other = model(2, formulation === 'chrono-10' ? 'equilibrated' : 'chrono-10');
    expect(() => createSpatialBeam({ ...other, checkpoint })).toThrow(/checkpoint/);
  }
}, 30000);

it('accepts mixed frame scenarios and rejects conflicting, nonphysical and unresolved sections', () => {
  const options = damped();
  const e = options.elements[0]!;
  const scalar = {
    nodes: [0, 1],
    up: [0, 1, 0],
    young: 1,
    shear: 1,
    area: 1,
    iy: 0.1,
    iz: 0.1,
    torsion: 0.2,
    density: 1,
  };
  for (const format of ['json', 'yaml'] as const) {
    const scene = {
      version: 1,
      type: 'frame',
      options: { ...options, elements: [e, scalar] },
    } as const;
    const loaded = loadContinuum(serializeContinuum(scene, format), format);
    if (loaded.type !== 'frame') throw Error(loaded.type);
    const expected = createFrame(scene.options);
    close(loaded.dampingMatrix!.flat(), expected.dampingMatrix!.flat());
    close(loaded.mass.flat(), expected.mass.flat());
    expect(() => fpmShapeFunctions(loaded, 1, 0)).toThrow(/FPM/);
    expect(() => fpmShapeFunctions(loaded, 0, 1.01)).toThrow();
  }
  const asymmetric = section(0).rigidityMatrix;
  asymmetric[0]![2] = 42;
  const bad = section(0).massMatrix;
  bad[3]![3] = 0.2;
  for (const props of [
    { massMatrix: bad },
    { massMatrix: undefined },
    { young: 4 },
    { endSection: { shear: 1 } },
    { rigidityMatrix: asymmetric },
    { rigidityMatrix: Array(6).fill(Array(6).fill(1)) },
    { endSection: { rigidityMatrix: [] } },
    { endSection: null },
    { formulation: 'full' },
    { dampingFactors: [1, 2, 3] },
    { endDampingFactors: [1, 2, 3, -1, 2, 3] },
  ]) {
    expect(() =>
      createFrame({ ...options, elements: [{ ...e, ...props } as FpmFrameElement] })
    ).toThrow();
  }
  expect(() => createSpatialBeam(options)).toThrow(/dampingFactors/);
  const b = model();
  expect(() =>
    createSparseSpatialBeam({ ...b, elements: [{ ...b.elements[0]!, cosserat: {} }] })
  ).toThrow(/cosserat/);
});
