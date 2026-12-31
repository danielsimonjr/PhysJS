import { describe, expect, it } from 'bun:test';
import {
  createFinitePlastic,
  createPlastic,
  createSparseFinitePlastic,
  createSparsePlastic,
  finitePlasticResponse,
  loadContinuum,
  plasticResponse,
  serializeContinuum,
  solveFinitePlastic,
  solvePlastic,
  solveSparseFinitePlastic,
  solveSparsePlastic,
  sparseFinitePlasticResponse,
  sparsePlasticResponse,
  type DruckerPragerOptions,
  type FinitePlasticOptions,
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
const frictionAngle = Math.atan(0.6);

function specimen(
  druckerPrager: DruckerPragerOptions,
  free: number[] = [],
  hardening = 100
): FinitePlasticOptions {
  return {
    nodes: basis.map((position, i) => ({
      position,
      fixed: [0, 1, 2].map((j) => !free.includes(3 * i + j)),
    })),
    elements: [{ ...tetra, hardening, druckerPrager }],
  };
}

function strainField(vol: number, gamma: number, finite: boolean) {
  const u = new Float64Array(12);
  const diag = finite ? Math.expm1(vol / 3) : vol / 3;
  u[3] = diag;
  u[7] = diag;
  u[11] = diag;
  u[6] = gamma;
  return u;
}

function assertTangentConsistent(
  evaluate: (u: Float64Array) => {
    internal: Float64Array;
    tangent: readonly (readonly number[])[];
  },
  u: Float64Array,
  eps = 1e-7,
  tol = 1e-5
) {
  const base = evaluate(u);
  const n = u.length;
  for (let col = 0; col < n; col++) {
    const up = u.slice();
    const um = u.slice();
    up[col] = u[col]! + eps;
    um[col] = u[col]! - eps;
    const fp = evaluate(up).internal;
    const fm = evaluate(um).internal;
    for (let row = 0; row < n; row++) {
      const fd = (fp[row]! - fm[row]!) / (2 * eps);
      const analytic = base.tangent[row]![col]!;
      expect(Math.abs(analytic - fd)).toBeLessThan(
        tol * Math.max(1, Math.abs(fd), Math.abs(analytic))
      );
    }
  }
}

describe('Drucker–Prager cap hardening and zero-dilation tension cutoff', () => {
  it('hardens under hydrostatic flat-cap compaction and retains irreversible compaction on unloading', () => {
    // K = E / (3 (1 - 2 nu)) = 1000 / 1.5 = 2000/3.
    const K = 2000 / 3;
    const pc0 = 30;
    const Hc = 200;
    const opts = specimen({ frictionAngle, capPressure: pc0, capHardening: Hc });
    for (const finite of [false, true]) {
      const dense = loadContinuum(
        serializeContinuum(
          { version: 1, type: finite ? 'finite-plastic' : 'plastic', options: opts },
          'yaml'
        ),
        'yaml'
      );
      const sparse = finite ? createSparseFinitePlastic(opts) : createSparsePlastic(opts);
      if (dense.type !== 'plastic' && dense.type !== 'finite-plastic') throw Error();
      if (sparse.type !== 'sparse-plastic' && sparse.type !== 'sparse-finite-plastic')
        throw Error();

      // Volumetric compression eps_v = -0.15 => trial meanStress = -K * 0.15 = -100 Pa < -30 Pa.
      const uComp = strainField(-0.15, 0, finite);
      const expectedCap = (K * 0.15 - pc0) / (K + Hc);
      const expectedPc = pc0 + Hc * expectedCap;

      dense.prescribed.set(uComp);
      sparse.prescribed.set(uComp);
      if (dense.type === 'plastic') solvePlastic(dense, { steps: 2 });
      else solveFinitePlastic(dense, { steps: 2 });
      if (sparse.type === 'sparse-plastic') solveSparsePlastic(sparse, { steps: 2 });
      else solveSparseFinitePlastic(sparse, { steps: 2 });

      for (const m of [dense, sparse]) {
        const r =
          m.type === 'plastic'
            ? plasticResponse(m)
            : m.type === 'sparse-plastic'
              ? sparsePlasticResponse(m)
              : m.type === 'finite-plastic'
                ? finitePlasticResponse(m)
                : sparseFinitePlasticResponse(m);
        const e = r.elements[0]!;
        if (e.type === 'truss') throw Error();
        expect(e.druckerPrager!.branch).toBe('elastic'); // at converged state, trial == converged
        expect(e.capPlasticStrain).toBeCloseTo(expectedCap, 11);
        expect(e.druckerPrager!.capPressure).toBeCloseTo(expectedPc, 10);
        expect(e.druckerPrager!.meanStress).toBeCloseTo(-expectedPc, 10);
        expect(e.druckerPrager!.plasticVolumetricStrain).toBeCloseTo(-expectedCap, 11);
        expect(e.druckerPrager!.capYieldFunction).toBeCloseTo(0, 10);
        expect(r.hardening).toBeCloseTo((0.5 * Hc * expectedCap ** 2) / 6, 10);
        expect(r.dissipated).toBeCloseTo((pc0 * expectedCap) / 6, 10);
      }

      // Unload to zero displacement: residual tensile stress equals K * expectedCap while compaction stays locked.
      dense.prescribed.fill(0);
      if (dense.type === 'plastic') solvePlastic(dense);
      else solveFinitePlastic(dense);
      const unloaded =
        dense.type === 'plastic' ? plasticResponse(dense) : finitePlasticResponse(dense);
      const eu = unloaded.elements[0]!;
      if (eu.type === 'truss') throw Error();
      expect(eu.capPlasticStrain).toBeCloseTo(expectedCap, 11);
      expect(eu.druckerPrager!.meanStress).toBeCloseTo(K * expectedCap, 9);
    }
  });

  it('produces exact consistent tangents across flat cap, cone-cap corner, and hardened elliptical cap', () => {
    const flatOpts = specimen({
      frictionAngle,
      dilationAngle: Math.atan(0.2),
      capPressure: 30,
      capHardening: 150,
    });
    const ellipOpts = specimen({
      frictionAngle,
      capPressure: 60,
      capHardening: 120,
      capEccentricity: 0.5,
    });

    for (const finite of [false, true]) {
      // 1. Flat cap pure compaction + cone-cap corner.
      const mFlat = finite ? createFinitePlastic(flatOpts) : createPlastic(flatOpts);
      const evalFlat = (u: Float64Array) =>
        mFlat.type === 'plastic' ? plasticResponse(mFlat, u) : finitePlasticResponse(mFlat, u);

      const uPureCap = strainField(-0.12, 0.02, finite);
      const rPureCap = evalFlat(uPureCap).elements[0]!;
      if (rPureCap.type === 'truss') throw Error();
      expect(rPureCap.druckerPrager!.branch).toBe('cap');
      assertTangentConsistent(evalFlat, uPureCap);

      const uCorner = strainField(-0.12, 0.2, finite);
      const rCorner = evalFlat(uCorner).elements[0]!;
      if (rCorner.type === 'truss') throw Error();
      expect(rCorner.druckerPrager!.branch).toBe('capCorner');
      expect(rCorner.druckerPrager!.yieldFunction).toBeCloseTo(0, 9);
      expect(rCorner.druckerPrager!.capYieldFunction).toBeCloseTo(0, 9);
      assertTangentConsistent(evalFlat, uCorner);

      // 2. Elliptical cap with combined shear + compression and cap hardening.
      const mEllip = finite ? createFinitePlastic(ellipOpts) : createPlastic(ellipOpts);
      const evalEllip = (u: Float64Array) =>
        mEllip.type === 'plastic' ? plasticResponse(mEllip, u) : finitePlasticResponse(mEllip, u);
      const uEllip = strainField(-0.14, 0.09, finite);
      const rEllip = evalEllip(uEllip).elements[0]!;
      if (rEllip.type === 'truss') throw Error();
      expect(rEllip.druckerPrager!.branch).toBe('cap');
      expect(rEllip.druckerPrager!.capYieldFunction).toBeCloseTo(0, 9);
      expect(rEllip.capPlasticStrain!).toBeGreaterThan(0);
      expect(rEllip.druckerPrager!.capPressure!).toBeGreaterThan(60);
      assertTangentConsistent(evalEllip, uEllip);

      // Also verify sparse solver converges quadratically on hardened elliptical cap (nonsymmetric LU).
      const sEllip = finite ? createSparseFinitePlastic(ellipOpts) : createSparsePlastic(ellipOpts);
      sEllip.prescribed.set(uEllip);
      const report =
        sEllip.type === 'sparse-plastic'
          ? solveSparsePlastic(sEllip, { steps: 3 })
          : solveSparseFinitePlastic(sEllip, { steps: 3 });
      expect(report.linear.every((r) => r.converged)).toBe(true);
    }
  });

  it('resolves zero-dilation perfect-plastic tensile trials beyond the apex and finite tension cutoffs', () => {
    // Without tensionCutoff, zero-dilation perfect plasticity beyond the apex still throws.
    const noCutoff = specimen({ frictionAngle, dilationAngle: 0 }, [], 0);
    const uBeyondApex = strainField(0.18, 0.01, false);
    expect(() => plasticResponse(createPlastic(noCutoff), uBeyondApex)).toThrow();

    // With tensionCutoff, zero-dilation perfect plasticity returns cleanly to the tensile apex/cutoff
    // with exact consistent tangents for both small-strain and finite-strain models.
    const zeroDilApex = specimen({ frictionAngle, dilationAngle: 0, tensionCutoff: 100 }, [], 0);
    const lowCutoff = specimen(
      { frictionAngle, dilationAngle: Math.atan(0.2), tensionCutoff: 25 },
      [],
      100
    );

    for (const finite of [false, true]) {
      const mApex = finite ? createFinitePlastic(zeroDilApex) : createPlastic(zeroDilApex);
      const evalApex = (u: Float64Array) =>
        mApex.type === 'plastic' ? plasticResponse(mApex, u) : finitePlasticResponse(mApex, u);
      const uApex = strainField(0.18, 0.01, finite);
      const rApex = evalApex(uApex).elements[0]!;
      if (rApex.type === 'truss') throw Error();
      expect(rApex.druckerPrager!.branch).toBe('tension');
      expect(rApex.vonMises).toBe(0);
      expect(rApex.druckerPrager!.meanStress).toBeCloseTo(40 / 0.6, 10);
      expect(rApex.tensionPlasticStrain!).toBeGreaterThan(0);
      assertTangentConsistent(evalApex, uApex);

      // Pure tension cutoff (meanStress = 25, elastic deviator) + cone-tension corner (meanStress = 25, active shear).
      const mCut = finite ? createFinitePlastic(lowCutoff) : createPlastic(lowCutoff);
      const evalCut = (u: Float64Array) =>
        mCut.type === 'plastic' ? plasticResponse(mCut, u) : finitePlasticResponse(mCut, u);

      const uPureTen = strainField(0.08, 0.01, finite);
      const rPureTen = evalCut(uPureTen).elements[0]!;
      if (rPureTen.type === 'truss') throw Error();
      expect(rPureTen.druckerPrager!.branch).toBe('tension');
      expect(rPureTen.druckerPrager!.meanStress).toBeCloseTo(25, 10);
      expect(rPureTen.tensionPlasticStrain!).toBeGreaterThan(0);
      assertTangentConsistent(evalCut, uPureTen);

      const uTenCorner = strainField(0.08, 0.12, finite);
      const rTenCorner = evalCut(uTenCorner).elements[0]!;
      if (rTenCorner.type === 'truss') throw Error();
      expect(rTenCorner.druckerPrager!.branch).toBe('tensionCorner');
      expect(rTenCorner.druckerPrager!.meanStress).toBeCloseTo(25, 10);
      expect(rTenCorner.druckerPrager!.yieldFunction).toBeCloseTo(0, 9);
      assertTangentConsistent(evalCut, uTenCorner);
    }
  });

  it('validates invalid cap and tension cutoff options', () => {
    expect(() => createPlastic(specimen({ frictionAngle, capPressure: 0 }))).toThrow(RangeError);
    expect(() => createPlastic(specimen({ frictionAngle, capHardening: 10 }))).toThrow(RangeError);
    expect(() => createPlastic(specimen({ frictionAngle, capEccentricity: 0.5 }))).toThrow(
      RangeError
    );
    expect(() =>
      createPlastic(specimen({ frictionAngle, capPressure: 50, capHardening: -1 }))
    ).toThrow(RangeError);
    expect(() => createPlastic(specimen({ frictionAngle, tensionCutoff: -1 }))).toThrow(RangeError);
  });
});
