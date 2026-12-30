import { describe, expect, it } from 'bun:test';
import {
  AdaptiveStepError,
  createFinitePlastic,
  createSparseFinitePlastic,
  finitePlasticResponse,
  sparseFinitePlasticResponse,
  solveFinitePlastic,
  solveSparseFinitePlastic,
  stepAdaptive,
  stepFinitePlastic,
  stepSparseFinitePlastic,
  loadContinuum,
  serializeContinuum,
  type FinitePlasticOptions,
} from '../src/continuum';

const tetra = {
  type: 'tetra',
  nodes: [0, 1, 2, 3],
  density: 1,
  young: 1000,
  poisson: 0.25,
  yieldStress: 40,
  hardening: 100,
} as const;
function specimen(drucker: boolean, free: number[] = []): FinitePlasticOptions {
  return {
    forceVolume: 'current',
    nodes: [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ].map((position, i) => ({ position, fixed: [0, 1, 2].map((j) => !free.includes(3 * i + j)) })),
    elements: [
      drucker
        ? { ...tetra, druckerPrager: { frictionAngle: Math.atan(0.6), calibration: 'tension' } }
        : tetra,
    ],
  };
}
function imposed(f: number[]) {
  const u = new Float64Array(12);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) u[3 * (j + 1) + i] = f[3 * i + j]! - Number(i === j);
  return u;
}
describe('current-volume finite plasticity', () => {
  it('differentiates J P under shear, volume change and apex return with fixed plastic history', () => {
    for (const dp of [false, true]) {
      const options = specimen(dp),
        d = createFinitePlastic(options),
        s = createSparseFinitePlastic(options);
      const reference = createFinitePlastic({ ...options, forceVolume: 'reference' });
      const past = imposed([1, 0.11, 0, 0, 1, 0, 0, 0, 1]);
      for (const m of [d, s, reference]) {
        m.prescribed.set(past);
        if (m.type === 'finite-plastic') solveFinitePlastic(m);
        else solveSparseFinitePlastic(m);
      }
      expect(s.history).toEqual(reference.history);
      const before = structuredClone(d);
      for (const f of [
        [1, 0.1, 0, 0, 1, 0, 0, 0, 1],
        [0.82, 0.13, 0, 0, 0.97, 0, 0.03, 0, 0.98],
        [1.16, 0.08, 0, 0, 1.16, 0, 0, 0, 1.16],
      ]) {
        const u = imposed(f),
          r = finitePlasticResponse(d, u),
          csr = sparseFinitePlasticResponse(s, u),
          base = finitePlasticResponse(reference, u);
        const e = r.elements[0]!;
        if (dp && f[0] === 1.16) expect(e.druckerPrager!.branch).toBe('apex');
        expect(r.elements).toEqual(base.elements);
        expect(r.elastic).toBe(base.elastic);
        expect(r.hardening).toBe(base.hardening);
        expect(r.dissipated).toBe(base.dissipated);
        expect(r.internal).toEqual(csr.internal);
        let skew = 0;
        const h = 1e-6;
        for (let i = 0; i < 12; i++) {
          expect(r.internal[i]!).toBeCloseTo(e.jacobian * base.internal[i]!, 10);
          const a = u.slice(),
            b = u.slice();
          a[i]! += h;
          b[i]! -= h;
          const plus = finitePlasticResponse(d, a),
            minus = finitePlasticResponse(d, b);
          for (let j = 0; j < 12; j++) {
            const k = r.tangent[j]![i]!;
            skew = Math.max(skew, Math.abs(k - r.tangent[i]![j]!));
            expect(k).toBeCloseTo(csr.tangent.get(j, i), 10);
            expect(k).toBeCloseTo((plus.internal[j]! - minus.internal[j]!) / (2 * h), 5);
          }
        }
        if (e.druckerPrager?.branch !== 'apex') expect(skew).toBeGreaterThan(0.1);
      }
      expect(d).toEqual(before);
    }
  });
  it('weights neighboring cells separately at a shared interface under nonuniform deformation', () => {
    const options = specimen(true);
    const mesh = createSparseFinitePlastic({
      ...options,
      nodes: [...options.nodes, { position: [0, 0, -1], fixed: [true, true, true] }],
      elements: [options.elements[0]!, { ...tetra, nodes: [0, 2, 1, 4] }],
    });
    const u = new Float64Array(15);
    // Opposite cells on z = 0. Their z stretches are 1.14 and 0.89.
    u[11] = 0.14;
    u[14] = 0.11;
    u[6] = 0.05;
    const r = sparseFinitePlasticResponse(mesh, u);
    const [top, bottom] = r.elements;
    expect(top!.jacobian).toBeCloseTo(1.14, 14);
    expect(bottom!.jacobian).toBeCloseTo(0.89, 14);
    for (const j of [0, 1, 2]) {
      // The common x tip has the same reference gradient in each cell.
      expect(r.internal[3 + j]).toBeCloseTo(
        (1.14 * top!.piola[j]![0]! + 0.89 * bottom!.piola[j]![0]!) / 6,
        11
      );
      expect(
        r.internal[j]! +
          r.internal[3 + j]! +
          r.internal[6 + j]! +
          r.internal[9 + j]! +
          r.internal[12 + j]!
      ).toBeCloseTo(0, 11);
    }
    const h = 1e-6;
    for (const k of [3, 6, 11, 14]) {
      const a = u.slice(),
        b = u.slice();
      a[k]! += h;
      b[k]! -= h;
      const plus = sparseFinitePlasticResponse(mesh, a),
        minus = sparseFinitePlasticResponse(mesh, b);
      for (let j = 0; j < 15; j++)
        expect(r.tangent.get(j, k)).toBeCloseTo(
          (plus.internal[j]! - minus.internal[j]!) / (2 * h),
          5
        );
    }
  });
  it('predicts the analytical nonzero work around a closed elastic cycle', () => {
    const options = { ...specimen(false), elements: [{ ...tetra, yieldStress: 1e5 }] };
    const A = 1.2,
      B = 1.05;
    function work(forceVolume: 'reference' | 'current') {
      const m = createFinitePlastic({ ...options, forceVolume });
      let result = 0;
      // Simpson integration along the four sides in (Fxx,Fyy) stretch space.
      for (const [a, b, da, db] of [
        [1, 1, A - 1, 0],
        [A, 1, 0, B - 1],
        [A, B, 1 - A, 0],
        [1, B, 0, 1 - B],
      ] as const) {
        const n = 32;
        for (let k = 0; k <= n; k++) {
          const f = imposed([a + (da * k) / n, 0, 0, 0, b + (db * k) / n, 0, 0, 0, 1]);
          const { internal } = finitePlasticResponse(m, f);
          const weight = k === 0 || k === n ? 1 : k % 2 ? 4 : 2;
          result += (weight * (internal[3]! * da + internal[7]! * db)) / (3 * n);
        }
      }
      return result;
    }
    // Curl of the weighted axial loads equals 2 μ V0 (log b − log a).
    const integral = (x: number) => x * Math.log(x) - x + 1;
    const exact = (800 / 6) * ((A - 1) * integral(B) - (B - 1) * integral(A));
    expect(work('reference')).toBeCloseTo(0, 9);
    expect(work('current')).toBeCloseTo(exact, 9);
  });
  it('solves the analytical current-volume traction and release with LU in both JSON and YAML models', () => {
    for (const dp of [false, true]) {
      const options = specimen(dp, [3, 7, 11]);
      const d = loadContinuum(serializeContinuum({ version: 1, type: 'finite-plastic', options }));
      const s = loadContinuum(
        serializeContinuum({ version: 1, type: 'sparse-finite-plastic', options }, 'yaml'),
        'yaml'
      );
      if (d.type !== 'finite-plastic' || s.type !== 'sparse-finite-plastic') throw Error();
      expect(d.forceVolume).toBe('current');
      expect(s.forceVolume).toBe('current');
      const logJ = dp ? 0.075 : 0.025;
      const force = (50 * Math.exp(logJ - 0.15)) / 6;
      for (const load of [force, 0]) {
        s.load[3] = d.load[3] = load;
        solveFinitePlastic(d, { steps: 8 });
        const report = solveSparseFinitePlastic(s, {
          steps: 8,
          linear: { ordering: 'COLAMD', maxRefinements: 2 },
        });
        expect(report.iterations).toBeGreaterThan(0);
        expect(report.linear).toHaveLength(report.iterations);
        expect(
          report.linear.every(
            (l) => l.converged && l.residual <= l.tolerance && (l.factorNonzeros ?? 0) > 0
          )
        ).toBe(true);
        for (const m of [s, d]) {
          expect(m.reaction[0]).toBeCloseTo(-load, 7);
          expect(m.displacement[3]).toBeCloseTo(Math.expm1(load ? 0.15 : 0.1), 8);
          for (const i of [7, 11])
            expect(m.displacement[i]).toBeCloseTo(
              Math.expm1((dp ? -0.025 : -0.05) - (load ? 0.0125 : 0)),
              8
            );
          expect(m.history[0]!.equivalentPlasticStrain).toBeCloseTo(0.1, 8);
        }
      }
    }
  });
  it('balances confined axial inertia with J P and retains the reference lumped mass', () => {
    for (const dp of [false, true]) {
      const options = specimen(dp, [3]);
      const d = createFinitePlastic(options),
        s = createSparseFinitePlastic(options);
      const h = 0.02,
        u = 0.1,
        e = Math.log1p(u);
      // Tension calibration gives k=1.2 and viscosity-free linear hardening.
      const multiplier = dp ? (1200 * e - 48) / (1200 + 240 + 144) : (800 * e - 40) / 1300;
      const tau = 1200 * e - (dp ? 1200 : 800) * multiplier;
      d.load[3] = s.load[3] = tau / 6 + u / (24 * h * h);
      stepFinitePlastic(d, h);
      stepSparseFinitePlastic(s, h);
      for (const m of [d, s]) {
        expect(m.displacement[3]).toBeCloseTo(u, 9);
        expect(m.velocity[3]).toBeCloseTo(u / h, 8);
        expect(m.reaction[0]).toBeCloseTo(-tau / 6, 8);
        expect(m.history[0]!.equivalentPlasticStrain).toBeCloseTo(multiplier * (dp ? 1.2 : 1), 9);
      }
    }
  });
  it('advances adaptive nonsymmetric systems and rolls back failed iterations', () => {
    const opts = specimen(true, [3, 7, 11]);
    const d = createFinitePlastic(opts),
      s = createSparseFinitePlastic(opts);
    for (const m of [s, d]) {
      m.load[3] = 15;
      const before = structuredClone(m);
      expect(() => stepAdaptive(m, 0.03, { maxAttempts: 1 })).toThrow(AdaptiveStepError);
      expect(m).toEqual(before);
      const r = stepAdaptive(m, 0.03, {
        relativeTolerance: 0.01,
        displacementTolerance: 1e-5,
        velocityTolerance: 1e-3,
        newton: m.type === 'finite-plastic' ? {} : { linear: { ordering: 'COLAMD' } },
      });
      expect(r.accepted).toBeGreaterThan(1);
      expect(m.history[0]!.equivalentPlasticStrain).toBeGreaterThan(0);
    }
    for (const i of s.free) expect(s.displacement[i]).toBeCloseTo(d.displacement[i]!, 8);
    expect(s.history[0]!.equivalentPlasticStrain).toBeCloseTo(
      d.history[0]!.equivalentPlasticStrain,
      8
    );
    s.load[3] = -30;
    const before = structuredClone(s);
    expect(() => solveSparseFinitePlastic(s, { steps: 4, maxIterations: 1 })).toThrow();
    expect(s).toEqual(before);
  });
  it('retains the reference default and rejects ambiguous volume or linear solver options', () => {
    const { forceVolume: _, ...mesh } = specimen(false, [3]);
    const d = createFinitePlastic(mesh),
      r = createFinitePlastic({ ...mesh, forceVolume: 'reference' });
    const u = imposed([1.2, 0, 0, 0, 1, 0, 0, 0, 1]);
    expect(finitePlasticResponse(d, u)).toEqual(finitePlasticResponse(r, u));
    for (const forceVolume of ['updated', false, null])
      expect(() =>
        loadContinuum(
          JSON.stringify({ version: 1, type: 'finite-plastic', options: { ...mesh, forceVolume } })
        )
      ).toThrow(/forceVolume/);
    expect(() =>
      solveSparseFinitePlastic(createSparseFinitePlastic(mesh), { linear: { ordering: 'COLAMD' } })
    ).toThrow();
    expect(() =>
      solveSparseFinitePlastic(createSparseFinitePlastic({ ...mesh, forceVolume: 'current' }), {
        linear: { preconditioner: 'jacobi' },
      })
    ).toThrow();
  });
});
