import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as mul,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  spatialBeamSection,
  spatialBeamRotation,
  spatialBeamResponse,
  sparseSpatialBeamResponse,
  spatialBeamCheckpoint,
  restoreSpatialBeam,
  cosseratSectionResponse,
  stepAdaptive,
  AdaptiveStepError,
  loadContinuum,
  serializeContinuum,
  type CosseratResponse,
  type SpatialBeam,
  type SpatialBeamElement,
} from '../src/index';

const read = (kind: string) =>
  readFileSync(new URL('./fixtures/chrono-beam-' + kind + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
const K = [800, 40, 24, 1.2, 1, 2];
const Y = [8, 0.8, 0.72, 0.048, 0.05, 0.12];
const H = [0.2, 0.11, 0.12, 0.14, 0.17, 0.15];
const B = [0.05, 0.07, 0.09, 0.08, 0.04, 0.06];
const law = (n = 3) => ({
  yield: Y,
  hardening: H.map((x, i) => (n & 1 ? x * K[i]! : 0)),
  kinematicHardening: B.map((x, i) => (n & 2 ? x * K[i]! : 0)),
});
const mat = {
  up: [0, 1, 0],
  young: 1000,
  shear: 400,
  density: 1.25,
  area: 0.8,
  iy: 0.001,
  iz: 0.002,
  torsion: 0.003,
  shearRigidity: [40, 24],
};
function model(n = 1, rule: 'variational' | 'average' = 'variational', L = 1) {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [(L * i) / n, 0, 0],
      fixed: Array<boolean>(6).fill(i === 0),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      ...mat,
      nodes: [i, i + 1],
      cosserat: { plasticity: law(), momentRule: rule },
    })),
  };
}
const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-10) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(tol);
};
const exact = { absoluteTolerance: 1e-11, relativeTolerance: 1e-11 };

it('matches native Chrono 10 Cosserat section cycles with perfect, isotropic, kinematic and combined hardening', () => {
  const rows = read('section');
  expect(rows).toHaveLength(616);
  let prev: CosseratResponse | undefined,
    corners = 0;
  for (const r of rows) {
    if (!r[2]) prev = undefined;
    const p = cosseratSectionResponse(K, r.slice(4, 10), law(r[0]), prev);
    for (let i = 0; i < 6; i++) {
      if (i === 1) {
        // The native Y-shear probe remains elastic even above yield.
        expect(r[11]).toBeCloseTo(40 * r[5]!, 11);
        expect(r[23]).toBe(0);
      } else {
        close(
          [p.stress[i]!, p.elasticStrain[i]!, p.plasticStrain[i]!, p.accumulated[i]!],
          [r[10 + i]!, r[16 + i]!, r[22 + i]!, r[28 + i]!],
          1e-12
        );
        const slope = r[34 + i]!;
        if (
          (r[0] === 3 && i === 0 && r[2] === 8 && (r[1] === 0 || r[1] === 6)) ||
          (i === 5 && r[1] === 6 && r[2] === 2)
        ) {
          // The trial lies exactly on a yield surface. Chrono central differences
          // sample the average of the two one-sided derivatives.
          const m = law(r[0]),
            hardening = m.hardening[i]! + m.kinematicHardening[i]!;
          expect(slope).toBeCloseTo(0.5 * K[i]! * (1 + hardening / (K[i]! + hardening)), 5);
          expect(p.tangent[i]).toBe(K[i]);
          corners++;
        } else expect(Math.abs(p.tangent[i]! - slope)).toBeLessThan(5e-8);
      }
      expect(p.accumulated[i]!).toBeGreaterThanOrEqual(prev?.accumulated[i] ?? 0);
      expect(Math.abs(p.plasticStrain[i]!)).toBeLessThanOrEqual(p.accumulated[i]!);
    }
    expect(p.dissipation).toBeCloseTo((prev?.dissipation ?? 0) + p.dissipated, 12);
    prev = p;
  }
  expect(corners).toBe(6);
}, 30000);

it('enforces all six signed yield constraints and the exact incremental work partition', () => {
  const plasticity = law(),
    signs = [1, -1, 1, -1, 1, -1];
  const z = cosseratSectionResponse(
    K,
    Y.map((y, i) => (2.75 * y * signs[i]!) / K[i]!),
    plasticity
  );
  const u = cosseratSectionResponse(K, z.plasticStrain, plasticity, z);
  close(u.stress, [0, 0, 0, 0, 0, 0]);
  close(u.plasticStrain, z.plasticStrain);
  expect(u.dissipated).toBe(0);
  let work = 0;
  for (let i = 0; i < 6; i++) {
    const p = z.plasticStrain[i]!,
      a = z.accumulated[i]!,
      h = plasticity.hardening[i]!,
      b = plasticity.kinematicHardening[i]!;
    expect(z.stress[i]! - b * p).toBeCloseTo(signs[i]! * (Y[i]! + h * a), 12);
    expect(z.tangent[i]).toBeCloseTo((K[i]! * (h + b)) / (K[i]! + h + b), 11);
    const y = Y[i]! / K[i]!;
    work += 0.5 * (y * Y[i]! + (Math.abs(z.strain[i]!) - y) * (Y[i]! + Math.abs(z.stress[i]!)));
  }
  expect(z.elastic + z.hardening + z.dissipated).toBeCloseTo(work, 12);
  const reverse = cosseratSectionResponse(
    K,
    z.strain.map((x) => -x),
    plasticity,
    u
  );
  for (let i = 0; i < 6; i++) expect(reverse.increment[i]).toBeGreaterThan(0);
});

it('checks ChElementBeamIGA section states and world actions, including rigid rotations and reversal', () => {
  const rows = read('iga');
  expect(rows).toHaveLength(132);
  let m: SpatialBeam | undefined;
  let gap = 0;
  for (const r of rows) {
    const L = r[0]!;
    if (!r[2]) m = createSpatialBeam(model(1, 'average', L));
    if (!m) throw Error('Missing first sample');
    m.displacement.set(r.slice(4, 7), 3);
    m.displacement[3]! -= L;
    m.rotation.set(r.slice(7, 15));
    const saved = m.plasticHistory.slice();
    const a = spatialBeamResponse(m),
      p = a.elements[0]!.cosserat!;
    expect(m.plasticHistory).toEqual(saved);
    close(p.strain, r.slice(15, 21), 1e-12);
    if (r[1] !== 8) {
      close(p.stress, r.slice(21, 27));
      close(a.plasticHistory, r.slice(27, 39));
      close(a.internal, r.slice(39));
    } else gap = Math.max(gap, Math.abs(p.stress[1]! - r[22]!));
    m.plasticHistory.set(a.plasticHistory);
    close(spatialBeamSection(m, 0, 1).position, r.slice(4, 7));
  }
  expect(gap).toBeCloseTo(1.188968687158864, 10);
}, 30000);

it('differentiates both moment rules under mixed finite rotations and plastic flow in all channels', () => {
  const q = [0.9, 0.32, -0.21, 0.09],
    unit = q.map((x) => x / Math.hypot(...q));
  for (const rule of ['variational', 'average'] as const) {
    const o = model(1, rule),
      d = createSpatialBeam(o),
      s = createSparseSpatialBeam(o);
    const half = axis([0.6, 0.48, 0.64], 0.14);
    const tip = rotate(unit, [1.03, 0.07, -0.065]);
    for (const m of [d, s]) {
      m.displacement.set([tip[0]! - 1, tip[1]!, tip[2]!], 3);
      m.rotation.set(
        mul(
          unit,
          half.map((x, i) => (i ? -x : x))
        )
      );
      m.rotation.set(mul(unit, half), 4);
    }
    const a = spatialBeamResponse(d),
      b = sparseSpatialBeamResponse(s);
    close(a.internal, b.internal);
    close(a.plasticHistory, b.plasticHistory);
    const h = 2e-7;
    function trial(j: number, dx: number) {
      const u = d.displacement.slice(),
        r = d.rotation.slice();
      const node = Math.floor(j / 6),
        k = j % 6;
      if (k < 3) u[3 * node + k]! += dx;
      else {
        const v = [0, 0, 0];
        v[k - 3] = 1;
        const idx = 4 * node;
        r.set(mul(axis(v, dx), Array.from(d.rotation.slice(idx, idx + 4))), idx);
      }
      return spatialBeamResponse(d, u, r);
    }
    for (let j = 0; j < 12; j++) {
      const plus = trial(j, h),
        minus = trial(j, -h);
      const slope = plus.internal.map((v, i) => (v - minus.internal[i]!) / (2 * h));
      const unit = new Array<number>(12).fill(0);
      unit[j] = 1;
      close(
        a.tangent.map((row) => row[j]!),
        slope,
        2e-6
      );
      close(b.tangent.matvec(unit), slope, 2e-6);
      if (rule === 'variational') {
        const potential = (z: typeof a) => z.elastic + z.hardening + z.dissipated;
        expect(
          Math.abs((potential(plus) - potential(minus)) / (2 * h) - a.internal[j]!)
        ).toBeLessThan(1e-7);
      }
    }
    d.rotation.set(
      Array.from(d.rotation.slice(4), (x) => -x),
      4
    );
    close(spatialBeamResponse(d).internal, a.internal);
  }
}, 30000);

it('retains residual curvature after a finite bending cycle and converges to a circular arc', () => {
  const M = 0.42,
    n = 4;
  const d = createSpatialBeam(model(n)),
    s = createSparseSpatialBeam(model(n));
  const permanent = (M - Y[5]!) / (K[5]! * (H[5]! + B[5]!));
  for (const [torque, angle] of [
    [M, M / K[5]! + permanent],
    [0, permanent],
  ] as const) {
    d.load[6 * n + 5] = s.load[6 * n + 5] = torque;
    solveSpatialBeam(d, { steps: 8, ...exact });
    solveSparseSpatialBeam(s, { steps: 8, ...exact });
    close(d.displacement, s.displacement);
    close(d.rotation, s.rotation);
    close(d.plasticHistory, s.plasticHistory);
    // Exact discrete arc of a linear, one-point member with constant curvature.
    const magnification = angle / (2 * n * Math.sin(angle / (2 * n)));
    const x = Math.sin(angle) / angle,
      y = (1 - Math.cos(angle)) / angle;
    for (const m of [s, d]) {
      expect(spatialBeamRotation(m, n)[2]).toBeCloseTo(angle, 9);
      close(m.displacement.slice(-3), [x * magnification - 1, y * magnification, 0]);
      expect(m.reaction[5]).toBeCloseTo(-torque, 10);
      for (let i = 0; i < n; i++) {
        const station = spatialBeamSection(m, i, 0.5);
        expect(station.moment[2]).toBeCloseTo(torque, 10);
        expect(station.cosserat!.plasticStrain[5]).toBeCloseTo(permanent, 10);
      }
    }
    if (!torque) {
      const r = spatialBeamResponse(d);
      expect(r.elastic).toBeLessThan(1e-17);
      expect(r.hardening).toBeCloseTo(0.5 * K[5]! * (H[5]! + B[5]!) * permanent ** 2, 11);
      expect(r.dissipation).toBeCloseTo(permanent * Y[5]!, 11);
      expect(r.dissipated).toBeLessThan(1e-12);
    }
  }
}, 30000);

it('replays native implicit load, release and reversal through a dense-to-sparse checkpoint', () => {
  const rows = read('dynamic');
  expect(rows).toHaveLength(80);
  const options = model();
  const o = {
    ...options,
    elements: options.elements.map((e) => ({
      ...e,
      cosserat: { ...e.cosserat, historyRule: 'velocity-predictor' as const },
    })),
  };
  let d: SpatialBeam | ReturnType<typeof createSparseSpatialBeam> = createSpatialBeam(o);
  for (const r of rows) {
    const t = r[3]!;
    d.load[6] = 11 * t;
    d.load[9] = 0.085 * t;
    if (d.type === 'spatial-beam') stepSpatialBeam(d, 0.002, exact);
    else stepSparseSpatialBeam(d, 0.002, exact);
    const h = d.plasticHistory,
      section = spatialBeamSection(d, 0, 0.5);
    close(
      [
        d.displacement[3]!,
        spatialBeamRotation(d, 1)[0]!,
        d.velocity[6]!,
        d.velocity[9]!,
        h[0]!,
        h[3]!,
        h[6]!,
        h[9]!,
        section.force[0]!,
        section.moment[0]!,
      ],
      r.slice(4, 14),
      1e-7
    );
    if (r[2] === 32) {
      const checkpoint = spatialBeamCheckpoint(d);
      for (const fmt of ['json', 'yaml'] as const) {
        const resumed = loadContinuum(
          serializeContinuum(
            { version: 1, type: 'sparse-spatial-beam', options: { ...o, checkpoint } },
            fmt
          ),
          fmt
        );
        if (resumed.type !== 'sparse-spatial-beam') throw Error(resumed.type);
        expect(spatialBeamCheckpoint(resumed)).toEqual(checkpoint);
        d = resumed;
      }
    }
  }
  expect(d.time).toBeCloseTo(0.16, 13);
}, 30000);

it('copies accepted material history across solvers and rolls back late load-step and adaptive failures', () => {
  const clamp = Array<boolean>(6).fill(true);
  const o = model(2);
  const setup = {
    nodes: [
      { position: [0, 0, 0], fixed: clamp },
      { position: [1, 0, 0], fixed: clamp },
      { position: [2, 0, 0], fixed: [false, true, true, true, true, true] },
    ],
    elements: [o.elements[0]!, { ...o.elements[1]!, nodes: [0, 2] }],
  };
  const d = createSpatialBeam(setup),
    s = createSparseSpatialBeam(setup);
  for (const m of [d, s]) {
    m.prescribed[6] = 0.06;
    m.load[12] = 12;
    const before = spatialBeamCheckpoint(m);
    // First substep yields the driven member and leaves the force-driven one elastic.
    // The latter requires a second correction only in the final substep.
    expect(() =>
      m.type === 'spatial-beam'
        ? solveSpatialBeam(m, { steps: 2, maxIterations: 1 })
        : solveSparseSpatialBeam(m, { steps: 2, maxIterations: 1 })
    ).toThrow();
    expect(spatialBeamCheckpoint(m)).toEqual(before);
  }
  solveSpatialBeam(d, { steps: 2, ...exact });
  expect(d.plasticHistory[0]!).toBeGreaterThan(0);
  expect(d.plasticHistory[12]!).toBeGreaterThan(0);
  const checkpoint = spatialBeamCheckpoint(d);
  restoreSpatialBeam(s, checkpoint);
  expect(spatialBeamCheckpoint(s)).toEqual(checkpoint);
  for (const m of [d, s]) {
    m.prescribed[6] = -0.05;
    const before = spatialBeamCheckpoint(m);
    expect(() => stepAdaptive(m, 0.002, { method: 'sdirk2' })).toThrow();
    expect(() => stepAdaptive(m, 0.002, { maxAttempts: 1, maxStep: 0.001 })).toThrow(
      AdaptiveStepError
    );
    expect(spatialBeamCheckpoint(m)).toEqual(before);
    const report = stepAdaptive(m, 0.002, { maxStep: 0.001 });
    expect(report.method).toBe('backward-euler');
    expect(m.plasticHistory[0]!).toBeLessThan(0);
    expect(m.plasticHistory[6]!).toBeGreaterThan(checkpoint.plasticHistory[6]!);
  }
  close(d.plasticHistory, s.plasticHistory);
  close(d.velocity, s.velocity);
}, 30000);

it('rejects incompatible sections and malformed or mismatched checkpoints without changing the beam', () => {
  const options = model();
  const setup = options.elements[0]!;
  const { shearRigidity: _transverse, ...thin } = setup;
  const build = (element: SpatialBeamElement) =>
    createSpatialBeam({ ...options, elements: [element] });
  for (const e of [
    thin,
    { ...setup, elasticAngle: 0.1 },
    { ...setup, shearCenter: [0.1, 0.2] },
    { ...setup, endSection: { area: 1 } },
    { ...setup, cosserat: { momentRule: 'bad' } },
    { ...setup, cosserat: { historyRule: 'velocity-predictor' } },
    { ...setup, cosserat: { plasticity: { yield: Y, hardening: [0, 0, -1, 0, 0, 0] } } },
    { ...setup, cosserat: { plasticity: { yield: [1, 1, 1, 1, 1, 0] } } },
    { ...setup, cosserat: { plasticity: { yield: [1, 1] } } },
  ])
    expect(() => build(e as SpatialBeamElement)).toThrow();
  const a = build(setup);
  const cp = spatialBeamCheckpoint(a);
  for (const changed of [
    { rotation: new Array<number>(8).fill(0) },
    { time: -1 },
    { load: Array<number>(12).fill(NaN) },
    { prescribed: new Array<number>(12).fill(0.2) },
    { plasticHistory: [0.1, ...cp.plasticHistory.slice(1)] },
    { plasticHistory: [] },
    { version: 2 },
    { extra: true },
  ])
    expect(() => restoreSpatialBeam(a, { ...cp, ...changed } as typeof cp)).toThrow();
  const other = build({ ...setup, cosserat: { plasticity: law(1) } });
  expect(() => restoreSpatialBeam(other, cp)).toThrow();
  expect(spatialBeamCheckpoint(a)).toEqual(cp);
  expect(() =>
    cosseratSectionResponse(K, Y, law(), { plasticStrain: Y, accumulated: [0, 0, 0, 0, 0, 0] })
  ).toThrow();
  a.rotation.set([0, 1, 0, 0], 4);
  expect(() => spatialBeamResponse(a)).toThrow();
});
