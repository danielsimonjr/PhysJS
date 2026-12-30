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
  spatialBeamResponse,
  sparseSpatialBeamResponse,
  spatialBeamDamping,
  spatialBeamBushingForces,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  stepAdaptive,
  spatialBeamCheckpoint,
  restoreSpatialBeam,
  serializeContinuum,
  loadContinuum,
  type SpatialBeamInput,
  type SpatialBeamBushing,
} from '../src/index';
const settings = { absoluteTolerance: 1e-11, relativeTolerance: 1e-11 };
const zero = [0, 0, 0],
  xyz = [0, 1, 2],
  X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  locked = Array<boolean>(6).fill(true);
function close(x: ArrayLike<number>, y: ArrayLike<number>, eps = 1e-10) {
  expect(x.length).toBe(y.length);
  expect(Math.max(...Array.from(x, (v, i) => Math.abs(v - y[i]!)))).toBeLessThan(eps);
}
function matrix(diag: number[]) {
  const k = diag.map((v, i) => diag.map((_, j) => (i === j ? v : 0)));
  for (const [i, m] of [0.18, -0.24, 0.12].entries())
    k[i]![i + 3] = k[i + 3]![i] = m * Math.sqrt(diag[i]! * diag[i + 3]!);
  k[2]![0] = k[0]![2] = 0.14 * Math.sqrt(diag[0]! * diag[2]!);
  return k;
}
function config(
  mode = 0,
  mate = 2,
  damp = 1,
  convention: 'energy' | 'chrono-10' = 'chrono-10'
): SpatialBeamInput {
  const nodes = [-0.25, 0.45].map((x) => ({ position: [x, 0, 0], mass: 2, inertia: 0.5 }));
  const rotation = mode === 1 ? [1, 0, 0, 0] : mul(axis(Z, 0.5), axis(X, -0.7));
  const stiffness = [80, 130, 174, ...(mate ? [15, 26, 34] : zero)],
    damping = [2, 5, 6, ...(mate ? [0.8, 1.2, 1.6] : zero)];
  const K = mate === 2 ? matrix(stiffness) : stiffness;
  const C = mate === 2 ? matrix(damping) : damping;
  return {
    nodes,
    elements: [],
    bushings: [
      {
        nodes: [0, 1],
        position: [0.06, 0.2, mode === 1 ? 0 : -0.08],
        rotation,
        stiffness: K,
        ...(damp && { damping: C }),
        ...(mate === 2 && { preload: [0.8, -0.7, 0.5, 0.35, 0.2, -0.25] }),
        convention,
      },
    ],
  };
}
const rows = readFileSync(new URL('./fixtures/chrono-beam-bushings.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((r) => r.split(',').map(Number));
it('matches ChLoadNodeXYZRotNodeXYZRot spherical, mate and generic bushing loads under imposed finite rotations', () => {
  let n = 0;
  for (const r of rows.filter((x) => x[0] === 0)) {
    const m = createSpatialBeam(config(0, r[1], r[2]));
    for (const k of [0, 1]) {
      const t = 4 + 13 * k;
      m.displacement.set(
        r.slice(t, t + 3).map((x, i) => x - m.rest[3 * k + i]!),
        3 * k
      );
      m.rotation.set(r.slice(t + 3, t + 7), 4 * k);
      m.velocity.set(r.slice(t + 7, t + 13), 6 * k);
    }
    const b = spatialBeamBushingForces(m)[0]!;
    close(
      [
        ...b.forceOnA,
        ...b.momentOnA,
        ...b.forceOnB,
        ...b.momentOnB,
        ...b.localForce,
        ...b.localTorque,
      ],
      r.slice(30, 48),
      1e-11
    );
    n++;
  }
  expect(n).toBe(18);
});
it('tracks two free Chrono mass nodes through load removal, including coupled damping and preload', () => {
  let n = 0;
  for (const [mode, mate, damp] of [
    [1, 0, 0],
    [2, 1, 1],
    [2, 2, 1],
  ] as const) {
    const m = (mate === 1 ? createSpatialBeam : createSparseSpatialBeam)(config(mode, mate, damp));
    for (let j = 1; j <= 20; j++) {
      m.load.set(j <= 10 ? [4, -7, mode === 1 ? 0 : 3] : zero);
      if (m.type === 'spatial-beam') stepSpatialBeam(m, 0.004, settings);
      else stepSparseSpatialBeam(m, 0.004, settings);
      const r = rows.find((x) => x[0] === mode && x[1] === mate && x[2] === damp && x[3] === j);
      if (!r) continue;
      for (const k of [0, 1]) {
        const t = 4 + 13 * k;
        close(
          m.displacement.slice(3 * k, 3 * k + 3).map((x, i) => x + m.rest[3 * k + i]!),
          r.slice(t, t + 3),
          mate === 2 ? 3e-9 : 4e-11
        );
        close(m.rotation.slice(4 * k, 4 * k + 4), r.slice(t + 3, t + 7), mate === 2 ? 8e-8 : 4e-10);
        close(m.velocity.slice(6 * k, 6 * k + 6), r.slice(t + 7, t + 13), mate === 2 ? 6e-6 : 6e-8);
      }
      const b = spatialBeamBushingForces(m)[0]!;
      close(
        [
          ...b.forceOnA,
          ...b.momentOnA,
          ...b.forceOnB,
          ...b.momentOnB,
          ...b.localForce,
          ...b.localTorque,
        ],
        r.slice(30, 48),
        mate === 2 ? 1.6e-5 : 7e-8
      );
      n++;
    }
  }
  expect(n).toBe(12);
}, 30000);
it('differentiates resisting loads, the offset couples and the co-rotating dashpot on both conventions', () => {
  for (const convention of ['energy', 'chrono-10'] as const) {
    const input = config(0, 2, 1, convention);
    const m = createSpatialBeam(input),
      s = createSparseSpatialBeam(input);
    const u = m.displacement,
      q = m.rotation,
      v = m.velocity;
    u.set([0.08, 0.02, 0.03, -0.06, 0.04, -0.12]);
    q.set(mul(axis(X, 1.6), axis(Y, -0.87)), 0);
    q.set(axis(Z, -0.92), 4);
    v.set([0.4, -0.1, 0.8, 0.7, 0.6, -0.2, 0.1, -0.7, -0.2, 0.5, -0.2, 0.1]);
    const e = spatialBeamResponse(m),
      d = spatialBeamDamping(m),
      es = sparseSpatialBeamResponse(s, u, q),
      ds = spatialBeamDamping(s, u, q, v);
    const b = spatialBeamBushingForces(m)[0]!;
    close(
      e.internal.map((x, i) => -x - d.internal[i]!),
      [...b.forceOnA, ...b.momentOnA, ...b.forceOnB, ...b.momentOnB]
    );
    expect(d.power).toBeCloseTo(
      v.reduce((sum, x, i) => sum + x * d.internal[i]!, 0),
      11
    );
    expect(b.dampingPower).toBeCloseTo(d.power, 11);
    if (convention === 'energy') expect(d.power).toBeGreaterThan(0);
    const h = 1e-6;
    for (let j = 0; j < 12; j++) {
      const delta = (sign: number) => {
        const node = Math.floor(j / 6),
          i = j % 3,
          du = u.slice(),
          dq = q.slice();
        if (j % 6 < 3) du[3 * node + i]! += sign * h;
        else
          dq.set(
            mul(axis([X, Y, Z][i]!, sign * h), Array.from(q.slice(4 * node, 4 * node + 4))),
            4 * node
          );
        return {
          e: spatialBeamResponse(m, du, dq),
          d: spatialBeamDamping(m, du, dq),
          v: spatialBeamDamping(
            m,
            u,
            q,
            v.map((x, k) => (j === k ? x + sign * h : x))
          ),
        };
      };
      const l = delta(-1),
        r = delta(1);
      if (convention === 'energy')
        expect((r.e.elastic - l.e.elastic) / (2 * h)).toBeCloseTo(e.internal[j]!, 6);
      for (let i = 0; i < 12; i++) {
        const K = e.tangent[i]![j]!,
          C = d.velocityTangent[i]![j]!,
          D = d.configurationTangent[i]![j]!;
        expect((r.e.internal[i]! - l.e.internal[i]!) / (2 * h)).toBeCloseTo(K, 5);
        expect((r.d.internal[i]! - l.d.internal[i]!) / (2 * h)).toBeCloseTo(D, 6);
        expect((r.v.internal[i]! - l.v.internal[i]!) / (2 * h)).toBeCloseTo(C, 6);
        expect(es.tangent.get(i, j)).toBeCloseTo(K, 10);
        expect(ds.configurationTangent.get(i, j)).toBeCloseTo(D, 10);
        expect(ds.velocityTangent.get(i, j)).toBeCloseTo(C, 10);
      }
    }
  }
}, 30000);
it('balances the force couple, even across an open gap, and resists no common spin', () => {
  const m = createSpatialBeam(config(0, 1, 1, 'energy'));
  m.displacement.set([0.05, 0.1, 0.2, 0.1, 0.23, 0.07]);
  m.rotation.set(axis(Y, 0.65), 0);
  // Global spin about Z plus an arbitrary common translation.
  const a = [-0.2, 0.1, 0.2],
    b = [0.55, 0.23, 0.07];
  m.velocity.set([
    -a[1]! + 0.12,
    a[0]! + 0.22,
    -0.08,
    0,
    0,
    1,
    -b[1]! + 0.12,
    b[0]! + 0.22,
    -0.08,
    0,
    0,
    1,
  ]);
  const x = spatialBeamBushingForces(m)[0]!;
  close(x.rate, [...zero, ...zero]);
  const ra = a.map((p, i) => p - b[i]!);
  const moment = xyz.map((i) => {
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    return x.momentOnA[i]! + x.momentOnB[i]! + ra[j]! * x.forceOnA[k]! - ra[k]! * x.forceOnA[j]!;
  });
  close(moment, zero);
  const native = spatialBeamBushingForces(
    createSpatialBeam(config(0, 1)),
    m.displacement,
    m.rotation,
    m.velocity
  )[0]!;
  close(x.forceOnB, native.forceOnB);
  expect(Math.hypot(...x.momentOnB.map((z, i) => z - native.momentOnB[i]!))).toBeGreaterThan(0.5);
});
it('rotates a free eccentric attachment around a fixed support and rejects a jump across the half-turn', () => {
  const input: SpatialBeamInput = {
    nodes: [
      { position: zero, mass: 1, inertia: 1, load: [0, 0, 0, 0, 0, 8] },
      { position: [1, 0, 0], mass: 1, inertia: 1, fixed: locked },
    ],
    elements: [],
    bushings: [{ nodes: [0, 1], position: [0.2, 0.3, 0], stiffness: [10, 12, 15, 2, 3, 4] }],
  };
  const m = createSparseSpatialBeam(input);
  solveSparseSpatialBeam(m, { steps: 12, ...settings });
  const goal = axis(Z, 2);
  close(m.rotation.slice(0, 4), goal);
  close(
    m.displacement.slice(0, 3),
    rotate(goal, [0.2, 0.3, 0]).map((x, i) => [0.2, 0.3, 0][i]! - x)
  );
  close(m.reaction.slice(6), [0, 0, 0, 0, 0, -8]);
  const prescribed = createSpatialBeam({
    ...input,
    nodes: input.nodes.map((n) => ({ ...n, fixed: locked })),
  });
  prescribed.prescribed[5] = 3.3;
  const before = spatialBeamCheckpoint(prescribed);
  expect(() => solveSpatialBeam(prescribed, { steps: 12 })).toThrow(/half-turn/);
  expect(spatialBeamCheckpoint(prescribed)).toEqual(before);
});
it('shares axial loading with a beam and restarts a damped trajectory across dense and sparse versions of a YAML or JSON model', () => {
  const options: SpatialBeamInput = {
    nodes: [
      { position: zero, fixed: locked },
      { position: X, load: [11, 0, 0, 0, 0, 0] },
      { position: [1, 0.3, 0], fixed: locked, mass: 1, inertia: 0.1 },
    ],
    elements: [
      {
        nodes: [0, 1],
        up: Y,
        young: 1000,
        shear: 400,
        density: 1.25,
        area: 1,
        iy: 0.001,
        iz: 0.002,
        torsion: 0.003,
      },
    ],
    bushings: [
      {
        nodes: [1, 2],
        position: X,
        stiffness: [100, 20, 30, 1, 1, 1],
        damping: [0.3, 0.5, 0.2, 0.1, 0.1, 0.1],
      },
    ],
  };
  const m = createSpatialBeam(options);
  solveSpatialBeam(m, settings);
  expect(m.displacement[3]).toBeCloseTo(0.01, 10);
  close(m.reaction.slice(12), [-1, 0, 0, 0, 0, -0.3]);
  m.load[6] = 0;
  stepAdaptive(m, 0.002, { maxStep: 0.001, relativeTolerance: 0.1, velocityTolerance: 0.05 });
  const checkpoint = spatialBeamCheckpoint(m);
  stepSpatialBeam(m, 0.001, settings);
  for (const format of ['json', 'yaml'] as const) {
    const s = loadContinuum(
      serializeContinuum(
        { version: 1, type: 'sparse-spatial-beam', options: { ...options, checkpoint } },
        format
      ),
      format
    );
    if (s.type !== 'sparse-spatial-beam') throw Error(s.type);
    stepSparseSpatialBeam(s, 0.001, settings);
    close(s.velocity, m.velocity);
    close(s.rotation, m.rotation);
    close(s.reaction, m.reaction, 1e-8);
    const before = spatialBeamCheckpoint(s);
    expect(() => stepAdaptive(s, 0.004, { maxAttempts: 1, maxStep: 0.001 })).toThrow();
    expect(spatialBeamCheckpoint(s)).toEqual(before);
  }
  const other = createSpatialBeam({
    ...options,
    bushings: [{ ...options.bushings![0]!, position: zero }],
  });
  expect(() => restoreSpatialBeam(other, checkpoint)).toThrow(/Incompatible/);
}, 30000);
it('checks node pairs, triads, passive matrices and load dimensions', () => {
  const input = config(),
    b = input.bushings![0]!;
  const K = matrix([1, 1, 1, 1, 1, 1]);
  K[1]![2] = 1;
  const bad: Partial<SpatialBeamBushing>[] = [
    { nodes: [1, 1] },
    { nodes: [0, 2] },
    { rotation: [1, 0, 0, 0.2] },
    { position: [1, 2] },
    { stiffness: [1, 0, 0, 0, -1, 2] },
    { stiffness: K },
    { damping: [1, 0, 1] },
    { preload: [0, 1, 2, 3, 4, Infinity] },
  ];
  for (const x of bad)
    expect(() => createSpatialBeam({ ...input, bushings: [{ ...b, ...x }] })).toThrow();
  const m = createSpatialBeam(input);
  expect(() =>
    spatialBeamBushingForces(m, m.displacement, m.rotation, new Float64Array(6))
  ).toThrow();
});

it('recovers native moving bushing moments with the separate body angular balance', () => {
  const m = createSpatialBeam({ ...config(2, 2, 1), rotaryRule: 'chrono-10' });
  const path = rows.filter((r) => r[0] === 2 && r[1] === 2 && r[2] === 1);
  expect(path).toHaveLength(4);
  for (let j = 1; j <= 20; j++) {
    m.load.set(j <= 10 ? [4, -7, 3] : zero);
    stepSpatialBeam(m, 0.004, settings);
    const r = path.find((x) => x[3] === j);
    if (!r) continue;
    const b = spatialBeamBushingForces(m)[0]!;
    close(b.momentOnA, r.slice(33, 36), 2e-8);
    close(b.momentOnB, r.slice(39, 42), 2e-8);
    close(m.velocity.slice(3, 6), r.slice(14, 17), 3e-9);
  }
}, 30000);
