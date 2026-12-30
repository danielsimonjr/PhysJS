import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as times,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialShell,
  createSparseSpatialShell,
  solveSpatialShell,
  solveSparseSpatialShell,
  spatialShellResponse,
  sparseSpatialShellResponse,
  spatialShellRotation,
  stepSpatialShell,
  stepSparseSpatialShell,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  type SpatialShell,
  type SparseSpatialShell,
  type SpatialShellOptions,
  type SpatialShellElement,
} from '../src/continuum';

const ids = [0, 1, 2, 3];
const material = {
  thickness: 0.1,
  young: 60000,
  density: 1,
  poisson: 0,
  formulation: 'reissner',
} as const;
const lower = {
  thickness: 0.05,
  density: 1,
  young1: 60000,
  young2: 60000,
  poisson12: 0.2,
  shear12: 25000,
  shear13: 25000,
  shear23: 25000,
};
const upper = {
  thickness: 0.05,
  density: 1,
  young1: 62000,
  young2: 45000,
  poisson12: 0.2,
  shear12: 22000,
  shear13: 22000,
  shear23: 18000,
  angle: 0.3,
};
const plasticity = {
  yieldStress: 1000,
  hardening: 12000,
  points: 17,
  hill: { f: 0.7, g: 0.5, h: 0.5, n: 1.7 },
};
const norm = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Math.hypot(...Array.from(a, (x, i) => x - b[i]!));
const rows = (name: string) =>
  readFileSync(new URL('./fixtures/' + name, import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
function strip(
  n: number,
  kind: 'isotropic' | 'standard' | 'chrono-orthotropic' | 'plastic' = 'isotropic'
): SpatialShellOptions {
  const span = kind === 'isotropic' ? 1 : 0.6;
  const nodes = Array.from({ length: 2 * (n + 1) }, (_, i) => ({
    position: [(Math.floor(i / 2) * span) / n, i % 2 ? 0.1 : -0.1, 0],
    fixed: new Array<boolean>(6).fill(i < 2),
  }));
  const elements = Array.from({ length: n }, (_, a): SpatialShellElement => {
    const nodes = [2 * a, 2 * a + 2, 2 * a + 3, 2 * a + 1];
    if (kind === 'isotropic') return { ...material, nodes };
    if (kind === 'plastic')
      return { nodes, formulation: 'reissner', layers: [lower, { ...upper, plasticity }] };
    return { nodes, formulation: 'reissner', sectionConvention: kind, layers: [lower, upper] };
  });
  return { nodes, elements };
}

type Model = SpatialShell | SparseSpatialShell;
const response = (s: Model) =>
  s.type === 'spatial-shell' ? spatialShellResponse(s) : sparseSpatialShellResponse(s);
const solve = (s: Model, steps = 1) =>
  s.type === 'spatial-shell'
    ? solveSpatialShell(s, { steps })
    : solveSparseSpatialShell(s, { steps });
const square = [
  [-0.5, -0.5, 0],
  [0.5, -0.5, 0],
  [0.5, 0.5, 0],
  [-0.5, 0.5, 0],
].map((position) => ({ position }));

// A bilinear quaternion whose corner norms are equal, with the desired
// curvature derivatives at its center, and two nontrivial edge shear ties.
function sample(section: SpatialShellElement) {
  const s = createSpatialShell({ nodes: square, elements: [section] });
  const fx = [1.03, 0.05, -0.09],
    fy = [-0.03, 0.975, 0.07],
    ku = [0.4, 0.6, 0.2],
    kv = [0.35, -0.25, 0.05];
  for (let i = 0; i < 4; i++) {
    const x = s.rest[3 * i]!,
      y = s.rest[3 * i + 1]!;
    s.displacement.set(
      fx.map((a, k) => a * x + fy[k]! * y - s.rest[3 * i + k]!),
      3 * i
    );
    const q = [1, ...ku.map((a, k) => 0.5 * (a * x + kv[k]! * y))];
    s.rotation.set(
      q.map((z) => z / Math.hypot(...q)),
      4 * i
    );
  }
  return s;
}

describe('six-field Reissner section and spatial increments', () => {
  it('matches twelve independent material components from Chrono isotropic and rotated orthotropic sections', () => {
    const data = rows('chrono-reissner-section.csv');
    expect(data.length).toBe(3);
    for (const [i, row] of data.entries()) {
      const s = sample(
        i < 2
          ? { nodes: ids, ...material, poisson: 0.25, torqueFactor: row[0]! }
          : {
              nodes: ids,
              formulation: 'reissner',
              sectionConvention: 'chrono-orthotropic',
              layers: [lower, upper],
            }
      );
      const p = spatialShellResponse(s).elements[0]!.reissner!;
      const strains = [...p.strainU, ...p.strainV, ...p.curvatureU, ...p.curvatureV];
      const stresses = [...p.forceU, ...p.forceV, ...p.momentU, ...p.momentV];
      expect(norm(strains, row.slice(1, 13))).toBeLessThan(1e-13);
      expect(norm(stresses, row.slice(13))).toBeLessThan(2e-10);
    }
  });

  it('preserves stress and energy under superposed rotations and independent quaternion sign flips', () => {
    const s = sample({
      nodes: ids,
      formulation: 'reissner',
      layers: [lower, { ...upper, plasticity }],
    });
    const before = spatialShellResponse(s);
    const q = axis([0.6, 0, 0.8], 2.98);
    for (let a = 0; a < 4; a++) {
      const x = Array.from(
        s.rest.slice(3 * a, 3 * a + 3),
        (z, j) => z + s.displacement[3 * a + j]!
      );
      s.displacement.set(
        rotate(q, x).map((v, k) => v + 1.5 - s.rest[3 * a + k]!),
        3 * a
      );
      const qa = times(q, Array.from(s.rotation.slice(4 * a, 4 * a + 4)));
      s.rotation.set(
        qa.map((x) => (a % 2 ? x : -x)),
        4 * a
      );
    }
    const after = spatialShellResponse(s);
    expect(norm(before.plasticHistory, after.plasticHistory)).toBeLessThan(1e-12);
    expect(after.elastic).toBeCloseTo(before.elastic, 10);
    for (let i = 0; i < 24; i += 3)
      expect(
        norm(rotate(q, Array.from(before.internal.slice(i, i + 3))), after.internal.slice(i, i + 3))
      ).toBeLessThan(1e-10);
  });

  it('differentiates all actions and physical moment tangents with plasticity and native elastic conventions', () => {
    for (const s of [
      sample({ nodes: ids, formulation: 'reissner', layers: [lower, { ...upper, plasticity }] }),
      sample({
        nodes: ids,
        formulation: 'reissner',
        sectionConvention: 'chrono-orthotropic',
        layers: [lower, upper],
      }),
    ]) {
      const state = spatialShellResponse(s);
      const energy = (r: typeof state) => r.elastic + r.hardening + r.dissipated;
      let forceError = 0,
        tangentError = 0;
      for (let i = 0; i < 24; i++) {
        const a = Math.floor(i / 6),
          k = i % 6,
          h = 1e-6;
        function evaluate(delta: number) {
          const q = s.rotation.slice(),
            u = s.displacement.slice();
          if (k < 3) u[3 * a + k]! += delta;
          else
            q.set(
              times(
                axis(
                  [3, 4, 5].map((j) => Number(k === j)),
                  delta
                ),
                Array.from(q.slice(4 * a, 4 * a + 4))
              ),
              4 * a
            );
          return spatialShellResponse(s, u, q);
        }
        const plus = evaluate(h),
          minus = evaluate(-h);
        forceError = Math.max(
          forceError,
          Math.abs((energy(plus) - energy(minus)) / (2 * h) - state.internal[i]!)
        );
        for (let j = 0; j < 24; j++)
          tangentError = Math.max(
            tangentError,
            Math.abs((plus.internal[j]! - minus.internal[j]!) / (2 * h) - state.tangent[j]![i]!)
          );
      }
      expect(forceError).toBeLessThan(2e-6);
      expect(tangentError).toBeLessThan(2e-5);
    }
  });

  it('reproduces a homogeneous axial solution and a known backward Euler tip inertia', () => {
    for (const dynamic of [false, true]) {
      for (const s of [createSpatialShell(strip(1)), createSparseSpatialShell(strip(1))]) {
        // EA/L = 1200 N/m, moving lumped mass 0.01 kg.
        const h = 0.01,
          force = 12 + (dynamic ? (0.01 * 0.01) / h ** 2 : 0);
        s.load[12] = s.load[18] = force / 2;
        if (dynamic) {
          if (s.type === 'spatial-shell') stepSpatialShell(s, h);
          else stepSparseSpatialShell(s, h);
        } else solve(s);
        expect(s.displacement[9]!).toBeCloseTo(0.01, 11);
        expect(s.reaction[0]! + s.reaction[6]!).toBeCloseTo(-12, 9);
        expect(response(s).elements[0]!.reissner!.forceU[0]!).toBeCloseTo(60, 9);
      }
    }
  });

  it('rejects unsupported reference geometry, material combinations and ambiguous relative frames', () => {
    const model = (overrides: object) => ({
      nodes: square,
      elements: [{ nodes: ids, ...material, ...overrides }],
    });
    for (const overrides of [
      { formulation: 'invalid' },
      { torqueFactor: 0 },
      { formulation: 'director', torqueFactor: 1 },
      { directors: ids.map(() => [0, 0, 1]) },
      { sectionConvention: 'bad' },
      { sectionConvention: 'chrono-orthotropic' },
    ])
      expect(() => createSpatialShell(model(overrides))).toThrow();
    const bad = strip(1, 'plastic');
    expect(() =>
      createSparseSpatialShell({
        ...bad,
        elements: [{ ...bad.elements[0]!, sectionConvention: 'chrono-orthotropic' }],
      })
    ).toThrow(/elastic/);
    expect(() =>
      createSpatialShell({
        ...model({}),
        nodes: [...square.slice(0, 3), { position: [-0.5, 0.5, 0.02] }],
      })
    ).toThrow(/flat/);
    const s = createSpatialShell(model({}));
    // A valid pair of corner directors can still make interpolation singular.
    s.rotation.set(axis([0, 0, 1], Math.PI / 2 - 2e-8));
    s.rotation.set(axis([0, 0, 1], -Math.PI / 2 + 2e-8), 4);
    expect(() => spatialShellResponse(s)).toThrow(/Ambiguous/);
    expect(() =>
      createSpatialShell(model({ formulation: 'director', sectionConvention: 'standard' }))
    ).toThrow();
  });
});

describe('whole-shell bending paths', () => {
  const cases = rows('chrono-shell-bending.csv');
  for (const [n, dispTol, turnTol, fDispTol, fTurnTol] of [
    [2, 0.0076, 0.0164, 2.3e-4, 7.7e-4],
    [4, 0.000125, 0.0003, 1.44e-5, 1.8e-5],
    [8, 7.4e-6, 1.8e-5, 8.6e-7, 1.1e-6],
    [16, 4.4e-7, 1.1e-6, 5.6e-8, 6.6e-8],
  ] as const)
    it(
      'follows native torque, unloading, reversal and transverse loading with ' + n + ' panels',
      () => {
        const s = createSparseSpatialShell(strip(n));
        const path = cases.filter((row) => row[0] === n);
        expect(path.length).toBe(16);
        for (const row of path) {
          const force = row[2]!,
            moment = row[3]!;
          s.localTorque[6 * n + 1] = s.localTorque[6 * n + 4] = moment / 2;
          s.load[12 * n + 2] = s.load[12 * n + 8] = force / 2;
          expect(solve(s).residual).toBeLessThan(3e-9);
          const displacement = s.displacement.slice(-3),
            turn = spatialShellRotation(s, 2 * n + 1);
          expect(norm(displacement, row.slice(4, 7))).toBeLessThan(force ? fDispTol : dispTol);
          expect(norm(turn, row.slice(7))).toBeLessThan(force ? fTurnTol : turnTol);
          expect(
            s.reaction[4]! + s.reaction[10]! + moment - force * (1 + displacement[0]!)
          ).toBeCloseTo(0, 7);
          if (!moment && !force) expect(Math.hypot(...s.displacement, ...turn)).toBeLessThan(1e-8);
          if (moment === 2) {
            // Independent exact elastica solution under a pure end moment, EI = 1.
            expect(
              norm(displacement, [Math.sin(2) / 2 - 1, 0, (Math.cos(2) - 1) / 2])
            ).toBeLessThan(0.35 / n ** 2);
            expect(Math.abs(turn[1]! - 2)).toBeLessThan(0.075 / n ** 4);
          }
        }
      },
      120000
    );

  it('matches native orthotropic laminate loading at three refinements and returns to zero on unload', () => {
    const data = rows('chrono-reissner-layers.csv');
    expect(data.length).toBe(24);
    for (const n of [3, 6, 12]) {
      const s = createSparseSpatialShell(strip(n, 'chrono-orthotropic'));
      for (const row of data.filter((values) => values[0] === n)) {
        s.localTorque[6 * n + 1] = s.localTorque[6 * n + 4] = row[3]! / 2;
        solve(s);
        expect(norm(s.displacement.slice(-3), row.slice(4, 7))).toBeLessThan(3e-6);
        expect(norm(spatialShellRotation(s, 2 * n + 1), row.slice(7))).toBeLessThan(1.4e-5);
      }
      expect(Math.hypot(...s.displacement)).toBeLessThan(1e-8);
    }
  }, 120000);
});

describe('coupled Reissner panels under world moments', () => {
  it('balances an unrestricted laminate end couple, retains plastic curvature and commits atomically', () => {
    for (const kind of ['standard', 'plastic'] as const) {
      const options = strip(3, kind);
      const sparse = createSparseSpatialShell(options),
        dense = createSpatialShell(options);
      for (const loaded of [true, false]) {
        for (const s of [dense, sparse]) {
          s.load[40] = s.load[46] = loaded ? 0.3 : 0;
          const r = solve(s, 8);
          expect(r.residual).toBeLessThan(1e-8);
          expect(s.reaction[4]! + s.reaction[10]!).toBeCloseTo(loaded ? -0.6 : 0, 8);
          expect(s.reaction[2]! + s.reaction[8]!).toBeCloseTo(0, 7);
          const result = response(s);
          const tip =
            kind === 'standard'
              ? loaded
                ? -0.105253157
                : 0
              : loaded
                ? -0.130529132
                : -0.025867331;
          expect(s.displacement.at(-1)!).toBeCloseTo(tip, 8);
          expect(result.plasticDissipation).toBeCloseTo(kind === 'standard' ? 0 : 0.038201702, 8);
          if (kind === 'plastic') {
            expect(result.elements[0]!.stations![0]!.reissner!.momentU[1]).toBeFinite();
            if (loaded) {
              s.load.fill(0);
              const snapshot = structuredClone(s);
              expect(() =>
                s.type === 'spatial-shell'
                  ? solveSpatialShell(s, { maxIterations: 1 })
                  : solveSparseSpatialShell(s, { maxIterations: 1 })
              ).toThrow();
              expect(s).toEqual(snapshot);
            }
          }
        }
        expect(norm(dense.displacement, sparse.displacement)).toBeLessThan(1e-10);
        expect(norm(dense.plasticHistory, sparse.plasticHistory)).toBeLessThan(1e-10);
      }
    }
  }, 120000);

  it('runs adaptive sparse dynamics with the same plastic scenario in JSON and YAML', () => {
    const options = strip(1, 'plastic');
    const outputs = [];
    for (const format of ['json', 'yaml'] as const) {
      const s = loadContinuum(
        serializeContinuum({ version: 1, type: 'sparse-spatial-shell', options }, format),
        format
      );
      if (s.type !== 'sparse-spatial-shell') throw Error();
      s.load[16] = s.load[22] = 0.1;
      const report = stepAdaptive(s, 0.0001, {
        relativeTolerance: 0.05,
        velocityTolerance: 0.01,
        angularVelocityTolerance: 0.02,
      });
      expect(report.method).toBe('backward-euler');
      expect(s.displacement.at(-1)!).toBeLessThan(0);
      outputs.push(s.displacement);
    }
    expect(outputs[0]).toEqual(outputs[1]!);
  }, 60000);
});

it('compares an implicit torque pulse and free rebound at each step with native Reissner shells', () => {
  const data = rows('chrono-reissner-motion.csv');
  expect(data.length).toBe(36);
  for (const [n, limit, rotationLimit] of [
    [2, 0.00182, 0.0224],
    [4, 0.00053, 0.0061],
    [8, 0.0003, 0.00306],
  ] as const) {
    const s = createSparseSpatialShell(strip(n));
    const path = data.filter((row) => row[0] === n);
    expect(path.length).toBe(12);
    for (const row of path) {
      s.localTorque[6 * n + 1] = s.localTorque[6 * n + 4] = row[2]! / 2;
      stepSparseSpatialShell(s, 0.001);
      expect(s.time).toBeCloseTo(row[1]! * 0.001, 13);
      expect(norm(s.displacement.slice(-3), row.slice(3, 6))).toBeLessThan(limit);
      expect(norm(spatialShellRotation(s, 2 * n + 1), row.slice(6))).toBeLessThan(rotationLimit);
    }
  }
}, 90000);
