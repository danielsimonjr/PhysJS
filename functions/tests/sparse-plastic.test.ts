import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  AdaptiveStepError,
  SparseSolveError,
  createPlastic,
  createSparsePlastic,
  loadContinuum,
  plasticResponse,
  serializeContinuum,
  solvePlastic,
  solveSparsePlastic,
  sparsePlasticResponse,
  stepAdaptive,
  stepPlastic,
  stepSparsePlastic,
  type PlasticOptions,
} from '../src/continuum';

const fixed = [true, true, true];
const basis = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const material = { young: 100000, yieldStress: 100, hardening: 10000, density: 2 };
const bar = { type: 'truss', nodes: [0, 1], area: 1, ...material } as const;
const tetra = { type: 'tetra', nodes: [0, 1, 2, 3], poisson: 0.25, ...material } as const;
const mixed: PlasticOptions = {
  damping: 2,
  nodes: basis.map((position, i) => ({ position, fixed: fixed.map((_, j) => j >= i) })),
  elements: [tetra, { ...bar, area: 0.05, yieldStress: 80 }],
};
const axial: PlasticOptions = {
  nodes: [
    { position: [0, 0, 0], fixed },
    { position: [1, 0, 0], fixed: [false, true, true], load: [131, 0, 0] },
  ],
  elements: [bar],
};

function compare(a: Float64Array, b: Float64Array, digits = 10) {
  expect(a.length).toBe(b.length);
  for (const [k, value] of a.entries()) expect(value).toBeCloseTo(b[k]!, digits);
}

describe('sparse plasticity', () => {
  it('reverses uniaxial yielding while retaining hardening and dissipation through unloading', () => {
    const s = loadContinuum(
      readFileSync(new URL('../../examples/sparse-plastic.yaml', import.meta.url), 'utf8'),
      'yaml'
    );
    if (s.type !== 'sparse-plastic') throw Error();
    expect(s.load[3]).toBe(110 / 6);
    for (const [stress, x, y, alpha] of [
      [110, 0.0021, -0.000775, 0.001],
      [0, 0.001, -0.0005, 0.001],
      [-120, -0.0012, 0.0003, 0.002],
      [0, 0, 0, 0.002],
    ] as const) {
      s.load[3] = stress / 6;
      const r = solveSparsePlastic(s, { steps: 3 });
      expect(r.linear).toHaveLength(r.iterations);
      expect(
        r.linear.every((l) => l.converged && l.residual <= l.tolerance && l.freeDofs === 3)
      ).toBe(true);
      expect(s.displacement[3]).toBeCloseTo(x, 12);
      expect(s.displacement[7]).toBeCloseTo(y, 12);
      expect(s.displacement[11]).toBeCloseTo(y, 12);
      expect(s.reaction[0]).toBeCloseTo(-stress / 6, 10);
      const state = sparsePlasticResponse(s);
      const e = state.elements[0]!;
      if (e.type !== 'tetra') throw Error();
      expect(e.stress[0]![0]).toBeCloseTo(stress, 9);
      expect(e.plasticStrain[0]![0]).toBeCloseTo(x - stress / material.young, 12);
      expect(e.equivalentPlasticStrain).toBeCloseTo(alpha, 12);
      expect(state.elastic).toBeCloseTo(stress ** 2 / (12 * material.young), 12);
      expect(state.hardening).toBeCloseTo((material.hardening * alpha ** 2) / 12, 12);
      expect(state.dissipated).toBeCloseTo((material.yieldStress * alpha) / 6, 12);
    }
  });

  it('recovers the free strains in four published MOOSE stress states under mixed control', () => {
    // idaholab/moose 5c358bfd900d49d32734012f541f61d419a518f1, modules/solid_mechanics/test/tests/j2_plasticity/gold
    for (const [axis, microstrain, yieldStress, stress] of [
      [2, [1, 1, 1], 1, [2, 2, 2]],
      [2, [0, 0, 3.5], 1, [2, 2, 3]],
      [0, [-3.5, 0, 0], 1, [-3, -2, -2]],
      [0, [-2.5, 0, 0], 2, [-3, -1, -1]],
    ] as const) {
      const s = createSparsePlastic({
        nodes: basis.map((position, k) => ({
          position,
          fixed: fixed.map((_, i) => k !== axis + 1 || i !== axis),
        })),
        elements: [{ ...tetra, young: 2e6, poisson: 0, hardening: 0, yieldStress }],
      });
      for (let i = 0; i < 3; i++) {
        if (i === axis) s.load[3 + i * 4] = stress[i] / 6;
        else s.prescribed[3 + i * 4] = microstrain[i]! * 1e-6;
      }
      expect(solveSparsePlastic(s).linear.length).toBeGreaterThan(0);
      expect(s.displacement[3 + axis * 4]).toBeCloseTo(microstrain[axis] * 1e-6, 14);
      const e = sparsePlasticResponse(s).elements[0]!;
      if (e.type !== 'tetra') throw Error();
      for (let i = 0; i < 3; i++) expect(e.stress[i]![i]).toBeCloseTo(stress[i]!, 11);
    }
  });

  it('differentiates the mixed truss and tetrahedron response from committed history without advancing it', () => {
    const s = createSparsePlastic(mixed);
    s.load[3] = 28;
    solveSparsePlastic(s);
    const before = structuredClone(s);
    const u = s.displacement.slice();
    u[3]! += 0.002;
    u[6] = 0.003;
    u[10] = -0.001;
    const trial = sparsePlasticResponse(s, u);
    expect(trial.tangent.format).toBe('csr');
    for (const e of trial.elements) expect(e.increment).toBeGreaterThan(0);
    const dense = createPlastic(mixed);
    dense.history = s.history;
    const reference = plasticResponse(dense, u);
    expect(trial.elements).toEqual(reference.elements);
    expect(trial.internal).toEqual(reference.internal);
    const h = 1e-8;
    for (let i = 0; i < u.length; i++) {
      const plus = u.slice(),
        minus = u.slice();
      plus[i]! += h;
      minus[i]! -= h;
      const a = sparsePlasticResponse(s, plus),
        b = sparsePlasticResponse(s, minus);
      for (let j = 0; j < u.length; j++) {
        const k = trial.tangent.get(j, i);
        expect(k).toBeCloseTo(reference.tangent[j]![i]!, 9);
        expect(k).toBeCloseTo((a.internal[j]! - b.internal[j]!) / (2 * h), 4);
      }
    }
    expect(s).toEqual(before);
  });

  for (const mode of ['static', 'transient'] as const) {
    it(
      'matches dense ' +
        mode +
        ' history under changing load direction, support motion and unloading',
      () => {
        const d = createPlastic(mixed);
        const s = loadContinuum(
          serializeContinuum({ version: 1, type: 'sparse-plastic', options: mixed })
        );
        if (s.type !== 'sparse-plastic') throw Error();
        for (const forces of [
          [28, 0, 0, 0, 0],
          [24, 5, 0, -2, 0],
          [-40, 3, -9, 2, 4],
          [0, 0, 0, 0, 0],
        ]) {
          for (const [k, i] of [3, 6, 7, 10, 11].entries()) d.load[i] = s.load[i] = forces[k]!;
          d.prescribed[4] = s.prescribed[4] = forces[2]! * 1e-5;
          if (mode === 'static') {
            solveSparsePlastic(s, { steps: 5, linear: { preconditioner: 'none' } });
            solvePlastic(d, { steps: 5 });
          } else {
            stepSparsePlastic(s, 0.01, { steps: 3 });
            stepPlastic(d, 0.01, { steps: 3 });
          }
          expect(s.time).toBe(d.time);
          compare(s.velocity, d.velocity, 8);
          compare(s.reaction, d.reaction, 7);
          compare(s.displacement, d.displacement);
          expect(s.previousLoad).toEqual(s.load);
          for (const [i, h] of s.history.entries()) {
            const prior = d.history[i]!;
            expect(h.equivalentPlasticStrain).toBeGreaterThan(0);
            expect(h.equivalentPlasticStrain).toBeCloseTo(prior.equivalentPlasticStrain, 10);
            compare(
              new Float64Array([h.plasticStrain].flat(2)),
              new Float64Array([prior.plasticStrain].flat(2))
            );
          }
        }
      }
    );
  }
});

describe('sparse plastic dynamics and failures', () => {
  it('converges to the analytical bilinear step response and discards rejected yielding trials', () => {
    // Unit mass, unit length and unit area. Match displacement and velocity at first yield.
    const w = Math.sqrt(100000),
      ty = Math.acos(1 - 100 / 131) / w;
    const vy = (131 / w) * Math.sin(w * ty);
    const kp = 100000 / 11,
      wp = Math.sqrt(kp);
    const angle = wp * (0.01 - ty);
    const u = 0.001 + (31 / kp) * (1 - Math.cos(angle)) + (vy / wp) * Math.sin(angle);
    const v = (31 / wp) * Math.sin(angle) + vy * Math.cos(angle);
    const alpha = (10 / 11) * (u - 0.001);
    let error = Infinity;
    for (const relativeTolerance of [1e-2, 1e-4, 1e-5]) {
      const s = createSparsePlastic(axial);
      const d = createPlastic(axial);
      const r = stepAdaptive(s, 0.01, {
        relativeTolerance,
        newton: { linear: { relativeTolerance: 1e-10 } },
      });
      stepAdaptive(d, 0.01, { relativeTolerance });
      expect(r.method).toBe('backward-euler');
      expect(r.rejected).toBeGreaterThan(0);
      compare(s.displacement, d.displacement, 12);
      compare(s.velocity, d.velocity, 10);
      const p = s.history[0]!.equivalentPlasticStrain;
      expect(p).toBeCloseTo(d.history[0]!.equivalentPlasticStrain, 12);
      const next = Math.max(
        Math.abs(s.displacement[3]! / u - 1),
        Math.abs(s.velocity[3]! / v - 1),
        Math.abs(p / alpha - 1)
      );
      expect(next).toBeLessThan(error);
      error = next;
    }
    expect(error).toBeLessThan(0.0025);
  });

  it('controls nonproportional flow using strain alone and undoes previously accepted adaptive steps', () => {
    const s = createSparsePlastic({
      nodes: basis.map((position) => ({ position, fixed })),
      elements: [tetra],
    });
    s.prescribed[3] = 0.003;
    solveSparsePlastic(s);
    s.prescribed[6] = 0.005;
    const saved = structuredClone(s);
    const history = s.history;
    let failure: unknown;
    try {
      stepAdaptive(s, 0.1, { maxStep: 0.025, maxAttempts: 1, strainTolerance: 0.01 });
    } catch (error) {
      failure = error;
    }
    if (!(failure instanceof AdaptiveStepError)) throw Error('Expected an attempt limit');
    expect(failure.report.accepted).toBe(1);
    expect(s.history).toBe(history);
    expect(s).toEqual(saved);
    const report = stepAdaptive(s, 0.1, { relativeTolerance: 0, strainTolerance: 1e-7 });
    // All coordinates are prescribed. Only plastic history contributes to the error.
    expect(report.rejected).toBeGreaterThan(0);
    expect(report.maxError).toBeLessThanOrEqual(1);
    stepSparsePlastic(saved, 0.1, { steps: 256 });
    expect(
      Math.abs(s.history[0]!.equivalentPlasticStrain - saved.history[0]!.equivalentPlasticStrain)
    ).toBeLessThan(1e-6);
  });

  it('rolls back accepted increments when a later perfect-plastic mechanism cannot carry load', () => {
    const s = loadContinuum(
      readFileSync(new URL('../../examples/plastic.yaml', import.meta.url), 'utf8').replace(
        'type: plastic',
        'type: sparse-plastic'
      ),
      'yaml'
    );
    if (s.type !== 'sparse-plastic') throw Error();
    solveSparsePlastic(s);
    expect(s.history[0]!.equivalentPlasticStrain).toBeCloseTo(0.001, 12);
    s.load[6] = 220;
    const saved = structuredClone(s);
    // Increment one hardens the first bar at 165 N, increment two exceeds the second bar's 200 N plateau.
    expect(() => solveSparsePlastic(s, { steps: 2 })).toThrow(SparseSolveError);
    expect(s).toEqual(saved);
    s.load.fill(0);
    solveSparsePlastic(s);
    expect(s.displacement[6]).toBeCloseTo(0.001, 12);
  });

  it('preserves motion, reactions, accepted loads and history on transient and adaptive failure', () => {
    const s = createSparsePlastic(mixed);
    s.load[3] = 28;
    solveSparsePlastic(s);
    s.prescribed[4] = 0.0001;
    s.load[3] = -40;
    const saved = structuredClone(s);
    const linear = { maxIterations: 1 };
    expect(() => stepSparsePlastic(s, 0.01, { linear })).toThrow(SparseSolveError);
    expect(s).toEqual(saved);
    expect(() => stepAdaptive(s, 0.01, { newton: { linear }, minStep: 0.01 })).toThrow(
      AdaptiveStepError
    );
    expect(s).toEqual(saved);
    expect(() => stepSparsePlastic(s, 0.01, { maxIterations: 1 })).toThrow(/Newton/);
    expect(s).toEqual(saved);
    expect(() => stepAdaptive(s, 0.01, { method: 'sdirk2' })).toThrow(/backward Euler/);
    expect(() => solveSparsePlastic(s, { linear: { relativeTolerance: -1 } })).toThrow();
    expect(() => sparsePlasticResponse(s, new Float64Array(3))).toThrow();
    expect(() => stepSparsePlastic(s, 0)).toThrow();
    stepSparsePlastic(s, 0.01);
    expect(s.history[0]!.equivalentPlasticStrain).toBeGreaterThan(
      saved.history[0]!.equivalentPlasticStrain
    );
  });
});

// Six tetrahedra per cell of the unit cube. Apply uniform x traction over the two
// exterior triangles of each positive x face and restrain the three coordinate planes.
it('cycles 3072 tetrahedra beyond the dense node limit with a sparse consistent tangent', () => {
  const n = 8,
    d = n + 1,
    offsets = [1, d, d * d];
  const nodes = Array.from({ length: d ** 3 }, (_, i) => {
    const xyz = [i % d, Math.floor(i / d) % d, Math.floor(i / (d * d))];
    return { position: xyz.map((v) => v / n), fixed: xyz.map((v) => v === 0) };
  });
  const elements = [];
  const traction = new Float64Array(3 * nodes.length);
  for (let y = 0; y < n; y++)
    for (let z = 0; z < n; z++) {
      const a = d * y + d * d * z;
      for (const i of [0, d, d + d * d, 0, d * d, d + d * d])
        traction[3 * (a + n + i)]! += 1 / (6 * n * n);
      for (let x = 0; x < n; x++)
        for (const i of offsets)
          for (const j of offsets)
            if (i !== j)
              elements.push({
                ...tetra,
                nodes: [a + x, a + x + i, a + x + i + j, a + x + 1 + d + d * d],
              });
    }
  const s = createSparsePlastic({ nodes, elements });
  expect(s.free.length).toBe(1944);
  expect(s.elements.length).toBe(3072);
  for (const [q, ex, ey, alpha] of [
    [110, 0.0021, -0.000775, 0.001],
    [0, 0.001, -0.0005, 0.001],
    [-120, -0.0012, 0.0003, 0.002],
    [0, 0, 0, 0.002],
  ] as const) {
    s.load.set(traction.map((v) => v * q));
    const r = solveSparsePlastic(s);
    expect(r.residual).toBeLessThan(2e-8);
    expect(r.linear.length).toBeGreaterThan(0);
    for (const solve of r.linear) expect(solve.nonzeros).toBeLessThan(40 * s.free.length);
    const err = s.displacement.reduce(
      (max, u, i) => Math.max(max, Math.abs(u - s.rest[i]! * (i % 3 ? ey : ex))),
      0
    );
    const strain = s.history.reduce(
      (max, h) => Math.max(max, Math.abs(h.equivalentPlasticStrain - alpha)),
      0
    );
    expect(err).toBeLessThan(1e-10);
    expect(strain).toBeLessThan(1e-10);
  }
}, 30000);
