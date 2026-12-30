import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  AdaptiveStepError,
  createPlastic,
  createSparsePlastic,
  createFinitePlastic,
  createSparseFinitePlastic,
  solvePlastic,
  solveSparsePlastic,
  solveFinitePlastic,
  solveSparseFinitePlastic,
  stepPlastic,
  stepSparsePlastic,
  stepFinitePlastic,
  stepSparseFinitePlastic,
  stepAdaptive,
  plasticResponse,
  sparsePlasticResponse,
  finitePlasticResponse,
  sparseFinitePlasticResponse,
  loadContinuum,
  serializeContinuum,
  type Plastic,
  type SparsePlastic,
  type FinitePlastic,
  type SparseFinitePlastic,
  type FinitePlasticOptions,
  type DruckerPragerOptions,
} from '../src/continuum';

const basis = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const tetra = {
  type: 'tetra',
  nodes: [0, 1, 2, 3],
  young: 1000,
  poisson: 0.25,
  density: 1,
  yieldStress: 40,
  hardening: 100,
} as const;
const frictionAngle = Math.atan(0.6),
  dilationAngle = Math.atan(0.2);
const axial = [3, 7, 11];
type Calibration = NonNullable<DruckerPragerOptions['calibration']>;
function specimen(
  flowAngle = dilationAngle,
  free: number[] = [],
  calibration: Calibration = 'shear',
  hardening = 100
): FinitePlasticOptions {
  return {
    nodes: basis.map((position, i) => ({
      position,
      fixed: [0, 1, 2].map((j) => !free.includes(3 * i + j)),
    })),
    elements: [
      {
        ...tetra,
        hardening,
        druckerPrager: { frictionAngle, dilationAngle: flowAngle, calibration },
      },
    ],
  };
}
function trialGradient(g: number[]) {
  const u = new Float64Array(12);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) u[(j + 1) * 3 + i] = g[3 * i + j]!;
  return u;
}
const shear = (x: number) => trialGradient([0, x, 0, 0, 0, 0, 0, 0, 0]);
function diagonal(e: number, finite: boolean) {
  const u = new Float64Array(12);
  for (const k of axial) u[k] = finite ? Math.expm1(e) : e;
  return u;
}
const evaluate = (m: Plastic | FinitePlastic, u?: Float64Array) =>
  m.type === 'plastic' ? plasticResponse(m, u) : finitePlasticResponse(m, u);
const sparseEvaluate = (m: SparsePlastic | SparseFinitePlastic, u?: Float64Array) =>
  m.type === 'sparse-plastic' ? sparsePlasticResponse(m, u) : sparseFinitePlasticResponse(m, u);
const equilibrate = (m: Plastic | FinitePlastic, steps = 1) =>
  m.type === 'plastic' ? solvePlastic(m, { steps }) : solveFinitePlastic(m, { steps });
function sparseEquilibrate(m: SparsePlastic | SparseFinitePlastic, steps = 1) {
  const options = { steps, linear: { ordering: 'COLAMD' } } as const;
  return m.type === 'sparse-plastic'
    ? solveSparsePlastic(m, options)
    : solveSparseFinitePlastic(m, options);
}
const example = (name: string) =>
  readFileSync(new URL('../../examples/' + name, import.meta.url), 'utf8');

describe('independent dilation in Drucker–Prager tetrahedra', () => {
  it('keeps the specified tensile and compressive strengths while changing irreversible lateral strain', () => {
    for (const finite of [false, true])
      for (const sign of [1, -1]) {
        const calibration = sign === 1 ? 'tension' : 'compression';
        const opts = specimen(dilationAngle, axial, calibration);
        const options = finite
          ? opts
          : {
              ...opts,
              elements: [
                {
                  ...opts.elements[0]!,
                  young: 100000,
                  yieldStress: 100,
                  hardening: 10000,
                  density: 2,
                },
              ],
            };
        const dense = loadContinuum(
          serializeContinuum({ version: 1, type: finite ? 'finite-plastic' : 'plastic', options })
        );
        const sparse =
          sign === 1
            ? finite
              ? loadContinuum(example('finite-dilation.json'))
              : loadContinuum(example('dilation.yaml'), 'yaml')
            : finite
              ? createSparseFinitePlastic(options)
              : createSparsePlastic(options);
        if (dense.type !== 'plastic' && dense.type !== 'finite-plastic') throw Error();
        if (sparse.type !== 'sparse-plastic' && sparse.type !== 'sparse-finite-plastic')
          throw Error();
        const alpha = finite ? 0.1 : 0.001,
          lambda = alpha / (1 + sign * 0.2),
          stress = sign * (finite ? 50 : 110);
        const young = options.elements[0]!.young;
        const axialSet = (sign + 0.2 / 3) * lambda,
          transverseSet = (-sign / 2 + 0.2 / 3) * lambda;
        const load = stress / (6 * (finite ? Math.exp(stress / young + axialSet) : 1));
        const strain = (x: number) => (finite ? Math.expm1(x) : x);
        if (sign === 1) expect(sparse.load[3]).toBeCloseTo(load, 12);
        let dissipation = 0;
        for (const applied of [load, 0]) {
          dense.load[3] = sparse.load[3] = applied;
          equilibrate(dense, 8);
          const report = sparseEquilibrate(sparse, 8);
          expect(report.iterations).toBeGreaterThan(0);
          expect(report.linear.every((l) => l.converged && (l.factorNonzeros ?? 0) > 0)).toBe(true);
          const a = evaluate(dense),
            b = sparseEvaluate(sparse);
          expect(a.dissipated).toBeCloseTo(b.dissipated, 9);
          if (applied) dissipation = a.dissipated;
          expect(a.dissipated).toBeCloseTo(dissipation, 9);
          for (const [model, response] of [
            [dense, a],
            [sparse, b],
          ] as const) {
            const e = response.elements[0]!;
            if (e.type !== 'tetra') throw Error();
            const t = applied ? stress : 0;
            expect(e.druckerPrager!.meanStress).toBeCloseTo(t / 3, 7);
            expect(e.druckerPrager!.plasticVolumetricStrain).toBeCloseTo(0.2 * lambda, 8);
            expect(e.equivalentPlasticStrain).toBeCloseTo(alpha, 8);
            expect(e.yieldStress).toBeCloseTo(Math.abs(stress), 7);
            expect(model.displacement[3]).toBeCloseTo(strain(axialSet + t / young), 8);
            for (const i of [7, 11])
              expect(model.displacement[i]).toBeCloseTo(
                strain(transverseSet - (0.25 * t) / young),
                8
              );
            expect(model.reaction[0]).toBeCloseTo(-applied, 7);
            expect(response.hardening).toBeCloseTo(
              (options.elements[0]!.hardening! * alpha ** 2) / 36,
              8
            );
            expect(response.dissipated).toBeGreaterThan(0);
            expect(e.deviatoricPlasticWork).toBeGreaterThan(0);
            if ('inversePlasticMetric' in e) {
              const metric = e.inversePlasticMetric;
              expect(metric[0]![0]).toBeCloseTo(Math.exp(-2 * axialSet), 8);
              expect(metric[1]![1]).toBeCloseTo(Math.exp(-2 * transverseSet), 8);
            } else expect(e.plasticStrain[1]![1]).toBeCloseTo(transverseSet, 9);
          }
        }
      }
  });
  it('recovers the prescribed pressure and volume at the apex, including the isochoric limit', () => {
    for (const finite of [false, true])
      for (const n of [0, 0.2])
        for (const h of [0, 100]) {
          const opts = specimen(Math.atan(n), [], 'shear', h);
          const d = finite ? createFinitePlastic(opts) : createPlastic(opts);
          const s = finite ? createSparseFinitePlastic(opts) : createSparsePlastic(opts);
          const u = diagonal(0.05, finite);
          d.prescribed.set(u);
          s.prescribed.set(u);
          if (!n && !h) {
            const initial = structuredClone([d, s]);
            expect(() => equilibrate(d, 8)).toThrow(/apex/);
            expect(() => sparseEquilibrate(s, 8)).toThrow(/apex/);
            expect([d, s]).toEqual(initial);
            continue;
          }
          // p_trial=100, q=0. Solve m (100 − K n λ) = 40 + H λ.
          const lambda = 20 / (400 * n + h),
            pressure = (40 + h * lambda) / 0.6;
          const trial = evaluate(d, u);
          const e = trial.elements[0]!;
          expect(e.druckerPrager!.branch).toBe('apex');
          expect(e.druckerPrager!.meanStress).toBeCloseTo(pressure, 10);
          expect(e.druckerPrager!.plasticVolumetricStrain).toBeCloseTo(n * lambda, 11);
          expect(e.equivalentPlasticStrain).toBeCloseTo(lambda, 11);
          expect(e.vonMises).toBe(0);
          expect(trial.hardening).toBeCloseTo(((n / 0.6) * h * lambda ** 2) / 12, 11);
          expect(trial.dissipated).toBeCloseTo(((n / 0.6) * 40 * lambda) / 6, 11);
          equilibrate(d);
          sparseEquilibrate(s);
          expect(s.history).toEqual(d.history);
          // Pure hydrostatic unloading preserves the accumulated metric and strain.
          const original = structuredClone(d.history);
          d.prescribed.set(diagonal((n * lambda) / 3, finite));
          equilibrate(d);
          expect(d.history).toEqual(original);
          expect(evaluate(d).elastic).toBeCloseTo(0, 10);
        }
  });
  it('matches the two independent volume/shear derivatives in both force conventions', () => {
    for (const mode of ['small', 'reference', 'current'] as const)
      for (const n of [0, 0.2]) {
        const opts = specimen(Math.atan(n), [], 'compression');
        const d =
          mode === 'small'
            ? createPlastic(opts)
            : createFinitePlastic({ ...opts, forceVolume: mode });
        const s =
          mode === 'small'
            ? createSparsePlastic(opts)
            : createSparseFinitePlastic({ ...opts, forceVolume: mode });
        d.prescribed.set(shear(0.11));
        s.prescribed.set(d.prescribed);
        equilibrate(d);
        sparseEquilibrate(s);
        const original = structuredClone([d, s]);
        for (const branch of ['cone', 'apex'] as const) {
          const u = trialGradient(
            branch === 'cone'
              ? [-0.03, 0.16, -0.03, 0, -0.02, 0.05, -0.12, 0, 0.03]
              : [0.16, 0.1, 0, 0, 0.16, 0, 0, 0, 0.16]
          );
          const r = evaluate(d, u),
            csr = sparseEvaluate(s, u);
          expect(r.elements[0]!.druckerPrager!.branch).toBe(branch);
          expect(r.internal).toEqual(csr.internal);
          const h = 1e-6;
          let skew = 0;
          for (let i = 0; i < 12; i++) {
            const up = u.slice(),
              down = u.slice();
            up[i]! += h;
            down[i]! -= h;
            const a = evaluate(d, up),
              b = evaluate(d, down);
            for (let j = 0; j < 12; j++) {
              const k = r.tangent[j]![i]!;
              skew = Math.max(skew, Math.abs(k - r.tangent[i]![j]!));
              expect(k).toBeCloseTo(csr.tangent.get(j, i), 10);
              expect(k).toBeCloseTo((a.internal[j]! - b.internal[j]!) / (2 * h), 5);
            }
          }
          if (branch === 'cone') expect(skew).toBeGreaterThan(1);
          expect([d, s]).toEqual(original);
        }
      }
  });
  it('balances backward Euler inertia under confined extension after yielding', () => {
    for (const finite of [false, true]) {
      const opts = specimen(dilationAngle, [3]);
      const d = finite ? createFinitePlastic(opts) : createPlastic(opts);
      const s = finite ? createSparseFinitePlastic(opts) : createSparsePlastic(opts);
      const dt = 0.02,
        u = 0.1,
        e = finite ? Math.log1p(u) : u;
      const lambda = (1200 * e - 40) / 1380;
      const axialStress = 1200 * e - (800 + (2000 * 0.2) / 3) * lambda;
      const force = axialStress / (6 * (finite ? 1 + u : 1));
      d.load[3] = s.load[3] = force + u / (24 * dt ** 2);
      if (d.type === 'plastic') stepPlastic(d, dt);
      else stepFinitePlastic(d, dt);
      if (s.type === 'sparse-plastic') stepSparsePlastic(s, dt);
      else stepSparseFinitePlastic(s, dt);
      for (const m of [s, d]) {
        expect(m.history[0]!.equivalentPlasticStrain).toBeCloseTo(lambda, 9);
        expect(m.displacement[3]).toBeCloseTo(u, 9);
        expect(m.velocity[3]).toBeCloseTo(u / dt, 8);
        expect(m.reaction[0]).toBeCloseTo(-force, 8);
      }
    }
  });
});

describe('non-associated work and solver selection', () => {
  it('converges to the integrated shear work and adapts on work history alone', () => {
    // Uniform monotone shear with no volume change. On the cone,
    // q=40+(100+K m n) alpha=40+180 alpha, p=−K n alpha.
    const opts = specimen();
    const start = 40 / (400 * Math.sqrt(3)),
      end = 0.2;
    const alpha = (400 * Math.sqrt(3) * end - 40) / 1380;
    const exact = 40 * alpha + 90 * alpha ** 2;
    const work = (m: Plastic | SparsePlastic) => {
      const e = m.history[0]!;
      if (e.type !== 'tetra') throw Error();
      expect(e.equivalentPlasticStrain).toBeCloseTo(alpha, 11);
      return e.deviatoricPlasticWork!;
    };
    const models = [createPlastic(opts), createSparsePlastic(opts)];
    for (const m of models) {
      m.prescribed.set(shear(start));
      if (m.type === 'plastic') solvePlastic(m);
      else solveSparsePlastic(m);
      m.prescribed.set(shear(end));
      const before = structuredClone(m);
      expect(() => stepAdaptive(m, 0.2, { maxAttempts: 1 })).toThrow(AdaptiveStepError);
      expect(m).toEqual(before);
      const report = stepAdaptive(m, 0.2, { relativeTolerance: 1e-4 });
      expect(report.rejected).toBeGreaterThan(0);
      expect(report.accepted).toBeGreaterThan(10);
      expect(Math.abs(work(m) - exact) / exact).toBeLessThan(0.005);
    }
    expect(models[0]!.history).toEqual(models[1]!.history);
    for (const steps of [1, 2, 8, 32, 128]) {
      const m = createSparsePlastic(opts);
      m.prescribed.set(shear(start));
      solveSparsePlastic(m);
      m.prescribed.set(shear(end));
      solveSparsePlastic(m, { steps });
      const r = sparsePlasticResponse(m);
      // Right endpoint quadrature error is exactly half the slope times
      // alpha squared divided by the number of equal plastic increments.
      expect(work(m) - exact).toBeCloseTo((90 * alpha ** 2) / steps, 10);
      expect(r.hardening).toBeCloseTo((100 * alpha ** 2) / 36, 11);
      expect(r.dissipated).toBeCloseTo((40 * alpha + 2 * work(m)) / 18, 11);
      const original = structuredClone(m.history);
      m.prescribed.set(shear(end - 0.02));
      solveSparsePlastic(m);
      expect(m.history).toEqual(original);
      expect(sparsePlasticResponse(m).dissipated).toBe(r.dissipated);
      m.prescribed.set(shear(-end));
      solveSparsePlastic(m, { steps: 16 });
      expect(sparsePlasticResponse(m).dissipated).toBeGreaterThan(r.dissipated);
    }
  });

  it('preserves noncoaxial history and work through adaptive rejection and failed sparse Newton updates', () => {
    const d = createFinitePlastic(specimen()),
      s = createSparseFinitePlastic(specimen());
    for (const m of [d, s]) {
      m.prescribed.set(shear(0.16));
      if (m.type === 'finite-plastic') solveFinitePlastic(m);
      else solveSparseFinitePlastic(m);
      const previous = m.history[0]!.deviatoricPlasticWork!;
      m.prescribed.set(trialGradient([0.02, 0.12, 0, 0, 0, 0, -0.25, 0, 0]));
      const before = structuredClone(m);
      expect(() => stepAdaptive(m, 0.1, { maxAttempts: 1 })).toThrow(AdaptiveStepError);
      expect(m).toEqual(before);
      const r = stepAdaptive(m, 0.1, { relativeTolerance: 5e-4 });
      expect(r.accepted).toBeGreaterThan(1);
      expect(m.history[0]!.deviatoricPlasticWork).toBeGreaterThan(previous);
      expect(m.time).toBe(0.1);
    }
    expect(d.history).toEqual(s.history);
    expect(d.reaction).toEqual(s.reaction);
    const opts = specimen(dilationAngle, axial, 'tension');
    for (const m of [createSparsePlastic(opts), createSparseFinitePlastic(opts)]) {
      m.load[3] = 7.3;
      sparseEquilibrate(m, 8);
      m.load[3] = -14;
      const before = structuredClone(m);
      const control = { steps: 4, maxIterations: 1 };
      expect(() =>
        m.type === 'sparse-plastic'
          ? solveSparsePlastic(m, control)
          : solveSparseFinitePlastic(m, control)
      ).toThrow();
      expect(m).toEqual(before);
    }
  });

  it('combines J2 and non-associated regions with a free common tip', () => {
    const opts = specimen(dilationAngle, [6]);
    const mesh = {
      nodes: [...opts.nodes, { position: [0, 0, -1], fixed: [true, true, true] }],
      elements: [opts.elements[0]!, { ...tetra, nodes: [0, 2, 1, 4] }],
    };
    for (const finite of [false, true]) {
      const d = finite ? createFinitePlastic(mesh) : createPlastic(mesh);
      const s = finite ? createSparseFinitePlastic(mesh) : createSparsePlastic(mesh);
      d.load[6] = s.load[6] = 10;
      equilibrate(d, 8);
      const report = sparseEquilibrate(s, 8);
      expect(report.linear.every((r) => (r.factorNonzeros ?? 0) > 0)).toBe(true);
      const dense = evaluate(d),
        sparse = sparseEvaluate(s);
      expect(d.displacement[6]).toBeCloseTo(s.displacement[6]!, 9);
      expect(s.displacement[6]).toBeGreaterThan(0.06);
      expect(sparse.internal[6]).toBeCloseTo(10, 8);
      expect(dense.dissipated).toBeCloseTo(sparse.dissipated, 9);
      const [flow, iso] = sparse.elements;
      expect(flow!.druckerPrager!.plasticVolumetricStrain).toBeGreaterThan(0);
      expect(iso!.druckerPrager).toBeUndefined();
      expect(iso!.equivalentPlasticStrain).toBeGreaterThan(0);
    }
  });

  it('recovers the associated default for equal angles and validates the angle, work and solver controls', () => {
    const opts = specimen(frictionAngle, [3]);
    const implicit = { ...opts, elements: [{ ...tetra, druckerPrager: { frictionAngle } }] };
    const u = shear(0.15);
    expect(plasticResponse(createPlastic(opts), u)).toEqual(
      plasticResponse(createPlastic(implicit), u)
    );
    expect(finitePlasticResponse(createFinitePlastic(opts), u)).toEqual(
      finitePlasticResponse(createFinitePlastic(implicit), u)
    );
    const associated = createSparsePlastic(opts);
    associated.load[3] = 10;
    const report = solveSparsePlastic(associated, { linear: { preconditioner: 'jacobi' } });
    expect(report.linear.some((r) => r.factorNonzeros !== undefined)).toBe(false);
    for (const angle of [-0.001, frictionAngle + 0.001, NaN, Infinity]) {
      expect(() => createPlastic(specimen(angle))).toThrow(/dilationAngle/);
      expect(() => createSparseFinitePlastic(specimen(angle))).toThrow(/dilationAngle/);
    }
    expect(() =>
      solveSparsePlastic(createSparsePlastic(specimen()), { linear: { preconditioner: 'none' } })
    ).toThrow();
    const m = createFinitePlastic(specimen());
    m.history = [{ ...m.history[0]!, deviatoricPlasticWork: -1 }];
    expect(() => finitePlasticResponse(m)).toThrow(/deviatoricPlasticWork/);
    const sm = createPlastic(specimen());
    const e = sm.history[0]!;
    if (e.type !== 'tetra') throw Error();
    sm.history = [{ ...e, deviatoricPlasticWork: NaN }];
    expect(() => plasticResponse(sm)).toThrow(/deviatoricPlasticWork/);
  });
});

it('rotates the Kirchhoff stress without changing non-associated dilation, work or reference history', () => {
  const model = createFinitePlastic(specimen());
  model.prescribed.set(shear(0.23));
  solveFinitePlastic(model);
  // A superposed rigid turn cycles x,y,z. The second gradient includes the turn itself.
  const a = finitePlasticResponse(
    model,
    trialGradient([0.06, 0.12, 0, 0, 0, 0.08, -0.19, 0, 0.01])
  );
  const b = finitePlasticResponse(
    model,
    trialGradient([-1.19, 0, 1.01, 1.06, -0.88, 0, 0, 1, -0.92])
  );
  const u = a.elements[0]!,
    v = b.elements[0]!;
  expect(u.druckerPrager!.branch).toBe('cone');
  expect(v.druckerPrager!.plasticVolumetricStrain).toBeCloseTo(
    u.druckerPrager!.plasticVolumetricStrain,
    11
  );
  expect(v.deviatoricPlasticWork).toBeCloseTo(u.deviatoricPlasticWork!, 10);
  expect(b.dissipated).toBeCloseTo(a.dissipated, 10);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      expect(v.kirchhoff[(i + 1) % 3]![(j + 1) % 3]).toBeCloseTo(u.kirchhoff[i]![j]!, 9);
      expect(v.inversePlasticMetric[i]![j]).toBeCloseTo(u.inversePlasticMetric[i]![j]!, 10);
    }
});

it('recovers uniform axial and lateral strain with sparse LU beyond the dense node limit', () => {
  // A 128 × 1 × 1 bar. Each unit cube contributes six tetrahedra.
  const n = 128;
  const nodes = Array.from({ length: 4 * (n + 1) }, (_, i) => {
    const position = [Math.floor(i / 4), i % 2, Math.floor(i / 2) % 2];
    return { position, fixed: position.map((v) => v === 0) };
  });
  const material = {
    ...tetra,
    young: 100000,
    yieldStress: 100,
    hardening: 10000,
    druckerPrager: { frictionAngle, dilationAngle, calibration: 'tension' },
  } as const;
  const elements = [];
  for (let a = 0; a < 4 * n; a += 4)
    for (const i of [1, 2, 4])
      for (const j of [1, 2, 4])
        if (i !== j) elements.push({ ...material, nodes: [a, a + i, a + i + j, a + 7] });
  for (const finite of [false, true]) {
    const m = finite
      ? createSparseFinitePlastic({ nodes, elements })
      : createSparsePlastic({ nodes, elements });
    expect(m.free.length).toBe(1028);
    const ex = 110 / 1e5 + (0.001 / 1.2) * (1 + 0.2 / 3),
      ey = (-0.25 * 110) / 1e5 + (0.001 / 1.2) * (-0.5 + 0.2 / 3);
    // Integrate the nominal traction over both triangles of the end face.
    for (const i of [0, 1, 3, 0, 2, 3])
      m.load[3 * (4 * n + i)]! += 110 / 6 / (finite ? Math.exp(ex) : 1);
    const r = m.type === 'sparse-plastic' ? solveSparsePlastic(m) : solveSparseFinitePlastic(m);
    expect(r.residual).toBeLessThan(1e-8);
    expect(
      r.linear.every(
        (l) =>
          l.converged && l.nonzeros < 20 * m.free.length && l.factorNonzeros! < 35 * m.free.length
      )
    ).toBe(true);
    const max = m.displacement.reduce((err, u, i) => {
      const e = i % 3 ? ey : ex;
      return Math.max(err, Math.abs(u - m.rest[i]! * (finite ? Math.expm1(e) : e)));
    }, 0);
    expect(max).toBeLessThan(1e-9);
    expect(m.history.every((h) => Math.abs(h.equivalentPlasticStrain - 0.001) < 1e-10)).toBe(true);
  }
}, 30000);

it('resolves the cone limit and bounded work at very small positive flow slopes', () => {
  for (const n of [1e-16, 1e-200]) {
    const m = createPlastic(specimen(n, [], 'shear', 0));
    const u = new Float64Array(12);
    // Here m p_trial = 40 and q_trial = 80. A positive slope leaves
    // q = q_trial K m n / (3μ + K m n) even at machine precision.
    u[3] = 0.1;
    const cone = plasticResponse(m, u).elements[0]!;
    expect(cone.druckerPrager!.branch).toBe('cone');
    expect(cone.vonMises / n).toBeCloseTo(80 / 3, 10);
    expect(cone.equivalentPlasticStrain).toBeCloseTo(1 / 15, 12);
    // At p_trial = 100 the apex is reachable, with finite work even
    // when the square of the plastic multiplier would overflow.
    u[3] = 0.15;
    const apex = plasticResponse(m, u);
    expect(apex.elements[0]!.druckerPrager!.branch).toBe('apex');
    expect(apex.elements[0]!.druckerPrager!.plasticVolumetricStrain).toBeCloseTo(0.05, 12);
    expect(apex.hardening).toBe(0);
    expect(apex.dissipated).toBeCloseTo(5 / 9, 12);
  }
});
