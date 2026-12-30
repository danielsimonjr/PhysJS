import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as mul,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  spatialBeamResponse,
  sparseSpatialBeamResponse,
  spatialBeamSection,
  spatialBeamCheckpoint,
  restoreSpatialBeam,
  solveSparseSpatialBeam,
  solveSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  stepAdaptive,
  AdaptiveStepError,
  loadContinuum,
  serializeContinuum,
  cosseratSectionResponse,
  type CosseratResponse,
  type CosseratBeam,
  type SpatialBeam,
  type SparseSpatialBeam,
} from '../src/index';

const mat = {
  up: [0, 1, 0],
  young: 1000,
  shear: 400,
  density: 1.25,
  area: 0.8,
  iy: 0.001,
  iz: 0.002,
  torsion: 0.003,
};
const K = [800, 40, 24, 1.2, 1, 2],
  R = [0.45, -0.22, 0.33, 0.76, -0.28, 0.56];
const Y = [8, 0.8, 0.72, 0.048, 0.05, 0.12],
  H = [160, 4.4, 2.88, 0.168, 0.17, 0.3],
  B = [40, 2.8, 2.16, 0.096, 0.04, 0.12];
const plasticity = { yield: Y, hardening: H, kinematicHardening: B };
const exact = { absoluteTolerance: 1e-11, relativeTolerance: 1e-11 };
function matrix(t: number) {
  const C = K.map(() => K.map(() => 0 as number)),
    a = [
      0.015, -0.08, 0.22, -0.12, 0.15, 0.08, 0.11, 0.06, -0.13, -0.1, 0.06, 0.04, -0.12, 0.08, 0.07,
    ];
  for (let i = 0; i < 6; i++) {
    C[i]![i] = K[i]! * (1 + t * R[i]!);
    for (let j = i + 1; j < 6; j++)
      C[i]![j] = C[j]![i] = (1 - 1.75 * t) * a.shift()! * Math.sqrt(K[i]! * K[j]!);
  }
  return C;
}
const read = (name: string) =>
  readFileSync(new URL('./fixtures/chrono-coupled-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((s) => s.split(',').map(Number));
function close(x: ArrayLike<number>, y: ArrayLike<number>, eps = 1e-11) {
  expect(x.length).toBe(y.length);
  expect(Math.max(...Array.from(x, (v, i) => Math.abs(v - y[i]!)))).toBeLessThan(eps);
}
const diagonal = (d: number[]) => d.map((v, i) => d.map((_, j) => (i === j ? v : 0)));
function coupled(t: number) {
  const a = diagonal(K);
  a[0]![3] = a[3]![0] = 6;
  return a.map((row) => row.map((x) => (1 + t) * x));
}
const nodes = (positions: number[]) =>
  positions.map((x, i) => ({ position: [x, 0, 0], fixed: Array<boolean>(6).fill(i === 0) }));
function setup(cosserat: CosseratBeam, positions = [0, 1]) {
  return {
    nodes: nodes(positions),
    elements: [{ ...mat, nodes: positions.map((_, i) => i), cosserat }],
  };
}

it('replays ChElasticityCosseratGeneric sections and enforces all yield conditions when native coupled plasticity exceeds one', () => {
  const rows = read('sections');
  expect(rows.length).toBe(110);
  let previous: CosseratResponse | undefined;
  for (const r of rows) {
    const C = matrix(r[0]!);
    if (!r[3]) previous = undefined;
    const p = cosseratSectionResponse(C, r.slice(5, 11), r[1] ? plasticity : undefined, previous);
    if (r[2] !== 7) {
      close(p.stress, r.slice(11, 17));
      close(p.plasticStrain, r.slice(17, 23));
      close(p.accumulated, r.slice(23, 29));
    } else if (r[3] === 3) {
      // Compare against the exact coupled axial/torque consistency solve.
      const k = C[0]![3]!;
      const x = 0.025 * 800 + 0.079 * k - Y[0]!,
        y = 0.025 * k + 0.079 * 1.2 - Y[3]!;
      const det = 1000 * 1.464 - k * k;
      const a = (x * 1.464 - y * k) / det,
        b = (y * 1000 - x * k) / det;
      close(p.plasticStrain, [a, 0, 0, b, 0, 0]);
      close([p.stress[0]!, p.stress[3]!], [8 + 200 * a, 0.048 + 0.264 * b]);
      expect(r[14]! - B[3]! * r[20]! - Y[3]! - H[3]! * r[26]!).toBeGreaterThan(0.0179);
    }
    if (r[1]) {
      for (let i = 0; i < 6; i++) {
        const stress = p.stress[i]! - B[i]! * p.plasticStrain[i]!;
        const bound = Y[i]! + H[i]! * p.accumulated[i]!;
        expect(Math.abs(stress)).toBeLessThan(bound + 1e-12);
        const dp = p.plasticStrain[i]! - (previous?.plasticStrain[i] ?? 0);
        expect(Math.abs(dp) * bound - stress * dp).toBeCloseTo(0, 13);
      }
      previous = p;
    } else expect(p.tangentMatrix).toEqual(C);
  }
}, 30000);

it('returns a symmetric algorithmic tangent and the work gradient during load reversal, including perfect plasticity', () => {
  const C = matrix(0);
  const preload = cosseratSectionResponse(C, [0.028, -0.032, 0.04, 0.06, -0.07, 0.02], plasticity);
  for (const law of [plasticity, { yield: Y }]) {
    const e = [-0.022, 0.045, 0.01, 0.02, 0.081, -0.013];
    const p = cosseratSectionResponse(C, e, law, preload);
    expect(p.increment.filter((x) => x > 0).length).toBeGreaterThan(1);
    const potential = (v: CosseratResponse) => v.elastic + v.hardening + v.dissipated;
    for (let j = 0; j < 6; j++) {
      const trial = (h: number) =>
        cosseratSectionResponse(
          C,
          e.map((v, i) => (i === j ? v + h : v)),
          law,
          preload
        );
      const h = 1e-7,
        a = trial(h),
        b = trial(-h);
      const row = p.tangentMatrix![j]!;
      expect(p.tangent[j]).toBe(row[j]);
      close(
        row,
        p.tangentMatrix!.map((r) => r[j]!)
      );
      close(
        row,
        a.stress.map((v, i) => (v - b.stress[i]!) / (2 * h)),
        1e-7
      );
      expect(Math.abs((potential(a) - potential(b)) / (2 * h) - p.stress[j]!)).toBeLessThan(1e-8);
      if (p.increment[j] && !('hardening' in law))
        close(
          row,
          K.map(() => 0)
        );
    }
  }
  // The diagonal input keeps its original constitutive rule.
  let x: CosseratResponse | undefined, y: CosseratResponse | undefined;
  for (const k of [1, 0.5, -1, -2, 0, 1.5]) {
    const e = [0.042, 0.032, 0.05, 0.062, 0.07, 0.09].map((v) => v * k);
    x = cosseratSectionResponse(K, e, plasticity, x);
    y = cosseratSectionResponse(diagonal(K), e, plasticity, y);
    close(x.stress, y.stress);
    close(x.tangent, y.tangent);
    close(x.accumulated, y.accumulated);
  }
  const small = cosseratSectionResponse(diagonal(K), [0.1, 0, 0, 0, 0, 0], {
    yield: Y,
    hardening: [1e-17, 0, 0, 0, 0, 0],
  });
  expect(small.tangent[0]! / 1e-17).toBeCloseTo(1, 12);
}, 30000);

it('differentiates all assembled columns of plastic midpoint and spline members under nonuniform rotations', () => {
  for (const momentRule of ['average', 'variational'] as const)
    for (const spline of [false, true]) {
      const o = setup(
        {
          rigidityMatrix: matrix(0),
          endRigidityMatrix: matrix(1),
          plasticity,
          momentRule,
          ...(spline && { spline: { degree: 2 } }),
        },
        spline ? [0, 0.5, 1] : [0, 1]
      );
      const d = createSpatialBeam(o),
        s = createSparseSpatialBeam(o);
      for (const [i, n] of o.nodes.entries()) {
        const x = n.position[0]!;
        d.displacement.set([0.023 * x, -0.052 * x, 0.067 * x], 3 * i);
        d.rotation.set(axis([0.6, 0.48, 0.64], 0.11 * x - 0.027), 4 * i);
      }
      s.displacement.set(d.displacement);
      s.rotation.set(d.rotation);
      const a = spatialBeamResponse(d),
        b = sparseSpatialBeamResponse(s);
      close(a.internal, b.internal);
      close(a.plasticHistory, b.plasticHistory);
      expect(a.dissipated).toBeGreaterThan(0);
      const h = 1e-7;
      for (let j = 0; j < d.mass.length; j++) {
        function trial(dx: number) {
          const u = d.displacement.slice(),
            q = d.rotation.slice(),
            i = Math.floor(j / 6),
            k = j % 6;
          if (k < 3) u[3 * i + k]! += dx;
          else {
            const v = [0, 0, 0];
            v[k - 3] = 1;
            q.set(mul(axis(v, dx), Array.from(d.rotation.slice(4 * i, 4 * i + 4))), 4 * i);
          }
          return spatialBeamResponse(d, u, q);
        }
        const p = trial(h),
          m = trial(-h),
          slope = p.internal.map((x, i) => (x - m.internal[i]!) / (2 * h));
        close(
          slope,
          a.tangent.map((row) => row[j]!),
          5e-6
        );
        close(slope, b.tangent.matvec(Array.from(d.mass, (_, i) => (i === j ? 1 : 0))), 5e-6);
        if (momentRule === 'variational') {
          const work = (x: typeof p) => x.elastic + x.hardening + x.dissipated;
          expect(Math.abs((work(p) - work(m)) / (2 * h) - a.internal[j]!)).toBeLessThan(2e-7);
        }
      }
      expect(d.plasticHistory.some(Boolean)).toBe(false);
    }
}, 30000);

it('replays native implicit tapered midpoint and cubic spline models with a global force and a local couple', () => {
  const rows = read('motion');
  expect(rows.length).toBe(72);
  let s: SpatialBeam | SparseSpatialBeam | undefined;
  for (const r of rows) {
    if (r[3] === 1) {
      const momentRule = 'average' as const;
      if (r[2]) {
        s = createSpatialBeam({
          nodes: nodes([0, 0.5, 1]),
          elements: [0, 1].map((i) => ({
            ...mat,
            nodes: [i, i + 1],
            cosserat: {
              momentRule,
              rigidityMatrix: matrix(i / 2),
              endRigidityMatrix: matrix((i + 1) / 2),
            },
          })),
        });
      } else
        s = createSparseSpatialBeam(
          setup(
            {
              momentRule,
              rigidityMatrix: matrix(0),
              spline: { degree: 3, rotationRule: 'span-log', massRule: 'equal' },
            },
            [0, 1 / 6, 0.5, 5 / 6, 1]
          )
        );
    }
    if (!s) throw Error('Incomplete native trajectory');
    s.load.set(
      [0.85, -0.11, 0.069].map((x) => x * r[4]!),
      s.mass.length - 6
    );
    s.localTorque.set(
      [0.002, -0.001, 0.003].map((x) => x * r[4]!),
      s.localTorque.length - 3
    );
    if (s.type === 'spatial-beam') stepSpatialBeam(s, 0.002, exact);
    else stepSparseSpatialBeam(s, 0.002, exact);
    close(s.displacement.slice(-3), r.slice(5, 8), 7e-8);
    close(s.rotation.slice(-4), r.slice(8, 12), 1e-6);
    close(s.velocity.slice(-6, -3), r.slice(12, 15), 2.8e-6);
    close(s.velocity.slice(-3), r.slice(15), 1e-4);
  }
}, 30000);

it('converges to the exact logarithmic axial and torsional compliance of a linearly tapered coupled section', () => {
  const target = [
    (Math.log(2) * (8 * 1.2 - 6 * 0.11)) / 924,
    (Math.log(2) * (800 * 0.11 - 6 * 8)) / 924,
  ];
  let last = Infinity;
  for (const n of [1, 2, 4, 8]) {
    const locations = Array.from({ length: n + 2 }, (_, i) =>
      Math.min(1, Math.max(0, (i - 0.5) / n))
    );
    const m = createSparseSpatialBeam(
      setup(
        {
          rigidityMatrix: coupled(0),
          endRigidityMatrix: coupled(1),
          spline: { degree: 2, integration: 'full' },
        },
        locations
      )
    );
    m.load.set([8, 0, 0, 0.11], m.mass.length - 6);
    solveSparseSpatialBeam(m, exact);
    const tip = [m.displacement.at(-3)!, 2 * Math.atan2(m.rotation.at(-3)!, m.rotation.at(-4)!)];
    const err = Math.max(...tip.map((x, i) => Math.abs(x - target[i]!)));
    expect(err).toBeLessThan(last / 10);
    last = err;
    close(m.reaction.slice(0, 6), [-8, 0, 0, -0.11, 0, 0], 1e-9);
    if (n === 8) close(tip, target, 1.4e-8);
  }
  const m = createSpatialBeam(
    setup(
      {
        rigidityMatrix: matrix(0),
        endRigidityMatrix: matrix(1),
        spline: { degree: 2, knots: [2, 2, 2, 3, 6, 6, 6] },
      },
      [0, 0.125, 0.625, 1]
    )
  );
  for (const [span, t, x] of [
    [0, 0, 0],
    [0, 1, 0.25],
    [1, 0, 0.25],
    [1, 0.5, 0.625],
    [1, 1, 1],
  ] as const) {
    const p = spatialBeamSection(m, span, t).cosserat!;
    close(p.tangentMatrix!.flat(), matrix(x).flat());
  }
}, 30000);

it('retains the coupled permanent set and station history during restart and rolls back failed implicit solves', () => {
  const o = setup(
    { rigidityMatrix: coupled(0), plasticity, spline: { degree: 2, massRule: 'consistent' } },
    [0, 0.5, 1]
  );
  const m = createSpatialBeam(o);
  m.load.set([12, 0, 0, 0.09], 12);
  solveSpatialBeam(m, { steps: 4, ...exact });
  const strain = 4 / 200,
    twist = 0.042 / 0.264;
  close(
    [m.displacement[6]!, 2 * Math.atan2(m.rotation[9]!, m.rotation[8]!)],
    [(12 * 1.2 - 0.09 * 6) / 924 + strain, (800 * 0.09 - 6 * 12) / 924 + twist],
    1e-10
  );
  const before = spatialBeamCheckpoint(m);
  const json = serializeContinuum(
    { version: 1, type: 'sparse-spatial-beam', options: { ...o, checkpoint: before } },
    'json'
  );
  const s = loadContinuum(json, 'json');
  if (s.type !== 'sparse-spatial-beam') throw Error(s.type);
  m.load.fill(0);
  s.load.fill(0);
  solveSpatialBeam(m, exact);
  solveSparseSpatialBeam(s, exact);
  close(s.velocity, m.velocity);
  close(s.plasticHistory, m.plasticHistory);
  close(
    [m.displacement[6]!, 2 * Math.atan2(m.rotation[9]!, m.rotation[8]!)],
    [strain, twist],
    1e-10
  );
  expect(sparseSpatialBeamResponse(s).dissipation).toBeCloseTo(8 * strain + 0.048 * twist, 10);
  s.load[12] = -19;
  const saved = spatialBeamCheckpoint(s);
  expect(() => stepSparseSpatialBeam(s, 0.04, { maxIterations: 1, ...exact })).toThrow();
  expect(spatialBeamCheckpoint(s)).toEqual(saved);
  expect(() => stepAdaptive(s, 0.002, { initialStep: 0.001, maxAttempts: 1 })).toThrow(
    AdaptiveStepError
  );
  expect(spatialBeamCheckpoint(s)).toEqual(saved);
  const yaml = serializeContinuum(
    { version: 1, type: 'spatial-beam', options: { ...o, checkpoint: saved } },
    'yaml'
  );
  const restored = loadContinuum(yaml, 'yaml');
  if (restored.type !== 'spatial-beam') throw Error(restored.type);
  stepSpatialBeam(restored, 0.002);
  stepSparseSpatialBeam(s, 0.002);
  close(restored.velocity, s.velocity, 1e-10);
  close(restored.plasticHistory, s.plasticHistory);
  const changed = createSpatialBeam(
    setup(
      { rigidityMatrix: coupled(0.2), plasticity, spline: { degree: 2, massRule: 'consistent' } },
      [0, 0.5, 1]
    )
  );
  expect(() => restoreSpatialBeam(changed, before)).toThrow(/Incompatible/);
}, 30000);

it('rejects malformed, nonsymmetric, indefinite and unresolved section matrices without aliasing valid input', () => {
  const asymmetric = matrix(0);
  asymmetric[1]![0]! += 0.002;
  const nonfinite = matrix(1);
  nonfinite[2]![2] = Infinity;
  const indefinite = diagonal(K);
  indefinite[0]![3] = indefinite[3]![0] = -32;
  const unresolved = diagonal(K);
  unresolved[0]![3] = unresolved[3]![0] = Math.sqrt(800 * 1.2) * (1 - 1e-15);
  for (const C of [[], [[]], K.map(() => [0, 1]), nonfinite, asymmetric, indefinite, unresolved]) {
    expect(() => createSpatialBeam(setup({ rigidityMatrix: C }))).toThrow();
    expect(() =>
      createSpatialBeam(setup({ rigidityMatrix: matrix(0), endRigidityMatrix: C }))
    ).toThrow();
  }
  expect(() => createSpatialBeam(setup({ endRigidityMatrix: matrix(0) }))).toThrow();
  const C = matrix(0),
    D = matrix(1),
    m = createSpatialBeam(setup({ rigidityMatrix: C, endRigidityMatrix: D }));
  C[0]![0] = D[0]![0] = 0;
  const p = spatialBeamSection(m, 0, 0).cosserat!;
  close(p.tangentMatrix!.flat(), matrix(0.5).flat());
  p.tangentMatrix![0]![0] = -1;
  close(spatialBeamSection(m, 0, 1).cosserat!.tangentMatrix!.flat(), matrix(0.5).flat());
}, 30000);

it('releases a trial yield face when other channels unload it and resolves strong hardening', () => {
  const y = [1, 1, 1, 1, 1, 1],
    C = diagonal(y);
  C[0]![1] = C[0]![2] = C[1]![0] = C[2]![0] = 0.6;
  // Elastic prediction [2.1, 2, 2] yields the axial face first. Both shear
  // corrections together leave axial stress below the threshold.
  const p = cosseratSectionResponse(C, [-15 / 14, 37 / 14, 37 / 14, 0, 0, 0], { yield: y });
  close(p.stress, [0.9, 1, 1, 0, 0, 0]);
  close(p.plasticStrain, [0, 1, 1, 0, 0, 0]);
  close(p.tangent, [0.28, 0, 0, 1, 1, 1]);
  const q = cosseratSectionResponse(diagonal(y), [2, 0, 0, 0, 0, 0], {
    yield: y,
    hardening: [1e18, 0, 0, 0, 0, 0],
  });
  expect(q.increment[0]! * 1e18).toBeCloseTo(1, 13);
  expect(q.tangent[0]).toBeCloseTo(1, 13);
});
