import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  AdaptiveStepError,
  createPlanarBeam,
  createPlastic,
  createSolid,
  loadContinuum,
  plasticResponse,
  solvePlastic,
  stepAdaptive,
  stepPlastic,
  stepSolid,
} from '../src/continuum';

const fixed = [true, true, true];
const bar = { type: 'truss' as const, nodes: [0, 1], area: 1, density: 2, young: 4 };
function oscillator(young = 4, damping = 0) {
  const s = createSolid({
    nodes: [
      { position: [0, 0, 0], fixed },
      { position: [1, 0, 0], fixed: [false, true, true] },
    ],
    elements: [{ ...bar, young }],
    damping,
  });
  s.displacement[3] = 0.1;
  return s;
}

function compressed() {
  const s = loadContinuum(
    readFileSync(new URL('../../examples/adaptive-solid.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
  if (s.type !== 'solid') throw Error();
  return s;
}

function failure(run: () => unknown) {
  try {
    run();
  } catch (e) {
    if (e instanceof AdaptiveStepError) return e;
    throw e;
  }
  throw Error('Expected the request to roll back');
}

describe('adaptive implicit stepping', () => {
  it('exhibits second and first order convergence under successive step ceilings', () => {
    for (const method of ['sdirk2', 'backward-euler'] as const) {
      let previous = 0;
      for (const n of [5, 10, 20]) {
        const s = oscillator();
        const report = stepAdaptive(s, 0.5, {
          method,
          maxStep: 0.5 / n,
          displacementTolerance: 1,
          velocityTolerance: 1,
        });
        expect(report.accepted).toBe(n);
        expect(report.rejected).toBe(0);
        expect(report.solves).toBe(n * (method === 'sdirk2' ? 6 : 3));
        expect(s.time).toBe(0.5);
        const error = Math.hypot(
          s.displacement[3]! - 0.1 * Math.cos(1),
          s.velocity[3]! + 0.2 * Math.sin(1)
        );
        if (previous)
          expect(Math.log2(previous / error)).toBeCloseTo(method === 'sdirk2' ? 2 : 1, 1);
        previous = error;
      }
    }
  });

  it('matches the full-step versus half-step estimate and accepts the two half steps', () => {
    const s = oscillator();
    const coarse = oscillator(),
      fine = oscillator();
    stepSolid(coarse, 0.2);
    stepSolid(fine, 0.2, { steps: 2 });
    const report = stepAdaptive(s, 0.2, {
      method: 'backward-euler',
      relativeTolerance: 0,
      displacementTolerance: 0.2,
      velocityTolerance: 0.5,
    });
    expect(report.accepted).toBe(1);
    expect(report.lastError).toBeCloseTo(
      Math.max(
        Math.abs(fine.displacement[3]! - coarse.displacement[3]!) / 0.2,
        Math.abs(fine.velocity[3]! - coarse.velocity[3]!) / 0.5
      ),
      13
    );
    expect(s.displacement).toEqual(fine.displacement);
    expect(s.velocity).toEqual(fine.velocity);
    expect(s.reaction).toEqual(fine.reaction);
  });

  it('resolves a fast decaying eigenmode and increases the step after the transient', () => {
    // u'' + 1001 u' + 1000 u = 0, u = 0.1 exp(−1000 t).
    const s = oscillator(1000, 1001);
    s.velocity[3] = -100;
    const report = stepAdaptive(s, 0.02, { relativeTolerance: 1e-4 });
    expect(report.method).toBe('sdirk2');
    expect(report.rejected).toBeGreaterThan(0);
    expect(report.maxError).toBeLessThanOrEqual(1);
    expect(report.maxAcceptedStep).toBeGreaterThan(5 * report.minAcceptedStep);
    expect(Math.abs(s.displacement[3]! - 0.1 * Math.exp(-20))).toBeLessThan(1e-10);
    expect(Math.abs(s.velocity[3]! + 100 * Math.exp(-20))).toBeLessThan(1e-7);
  });

  it('recovers from a failed Newton solve and converges to the independent finite-strain solution', () => {
    // SciPy DOP853 and Radau integration of the scalar neo-Hookean equation in CONTINUUM.md.
    const u = -0.682099916324,
      v = -25.3460706296;
    let previous = Infinity;
    for (const relativeTolerance of [1e-2, 1e-3, 1e-4, 1e-5]) {
      const s = compressed();
      const report = stepAdaptive(s, 0.035, { relativeTolerance, newton: { maxIterations: 3 } });
      expect(report.solverFailures).toBeGreaterThan(0);
      expect(report.rejected).toBeGreaterThanOrEqual(report.solverFailures);
      expect(report.elapsed).toBe(0.035);
      expect(report.maxError).toBeLessThanOrEqual(1);
      expect(s.time).toBe(0.035);
      const error = Math.hypot(s.displacement[3]! - u, (s.velocity[3]! - v) / 30);
      expect(error).toBeLessThan(0.5 * previous);
      previous = error;
    }
    expect(previous).toBeLessThan(0.0001);
  });

  it('retries a singular effective tangent at smaller step size', () => {
    // Compression gives transverse stiffness −4 N/m. M/h² cancels it at h = 0.5 s.
    const s = createSolid({
      nodes: [
        { position: [0, 0, 0], fixed },
        { position: [1, 0, 0], fixed: [true, false, true], load: [0, 0.01, 0] },
      ],
      elements: [bar],
    });
    s.displacement[3] = -0.5;
    const report = stepAdaptive(s, 0.5, { method: 'backward-euler', relativeTolerance: 0.01 });
    expect(report.solverFailures).toBeGreaterThan(0);
    expect(s.displacement[3]).toBe(-0.5);
    expect(s.displacement[4]).toBeGreaterThan(0);
  });

  it('tracks angular motion on a beam with a torque and nonzero rotary inertia', () => {
    // J = 1 kg m², θ'' + 4θ = 0.4.
    const s = createPlanarBeam({
      nodes: [
        { position: [0, 0], fixed },
        { position: [1, 0], fixed: [true, true, false], load: [0, 0, 0.4] },
      ],
      elements: [{ nodes: [0, 1], young: 1, area: 10, density: 2, iz: 1 }],
    });
    const u = s.displacement,
      v = s.velocity,
      reaction = s.reaction;
    stepAdaptive(s, 0.5, { relativeTolerance: 1e-5 });
    expect(s.displacement).toBe(u);
    expect(s.velocity).toBe(v);
    expect(s.reaction).toBe(reaction);
    expect(u[5]).toBeCloseTo(0.1 * (1 - Math.cos(1)), 4);
    expect(v[5]).toBeCloseTo(0.2 * Math.sin(1), 4);
    expect(reaction[2]).toBeCloseTo(2 * u[5]!, 10);
    expect(s.previousLoad).toEqual(s.load);
  });

  it('uses the whole support ramp and avoids a roundoff-sized terminal step', () => {
    const s = createPlanarBeam({
      nodes: [
        { position: [0, 0], fixed },
        { position: [1, 0], fixed, prescribed: [0.1, 0, 0] },
      ],
      elements: [{ nodes: [0, 1], young: 10, area: 1, density: 2, iz: 0.1 }],
      damping: 2,
    });
    const report = stepAdaptive(s, 1, { maxStep: 0.1 });
    expect(report.accepted).toBe(10);
    expect(s.displacement[3]).toBe(0.1);
    expect(s.velocity[3]).toBeCloseTo(0.1, 12);
    expect(s.reaction[3]).toBeCloseTo(1.2, 10);
    expect(s.prescribed[3]).toBe(0.1);
    const moving = oscillator();
    const other = stepAdaptive(moving, 1, { maxStep: 0.1, relativeTolerance: 0.1 });
    expect(other.accepted).toBe(10);
    expect(other.elapsed).toBe(1);
  });
});

describe('adaptive plastic history and failure handling', () => {
  function coupon() {
    const s = createPlastic({
      nodes: [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ].map((position) => ({ position, fixed })),
      elements: [
        {
          type: 'tetra',
          nodes: [0, 1, 2, 3],
          young: 1e5,
          density: 2,
          poisson: 0.25,
          yieldStress: 100,
          hardening: 10000,
        },
      ],
    });
    s.prescribed[3] = 0.003;
    solvePlastic(s);
    s.prescribed[6] = 0.005;
    return s;
  }

  it('controls nonproportional plastic flow even if there are no free displacement unknowns', () => {
    const reference = coupon();
    stepPlastic(reference, 0.1, { steps: 256 });
    const alpha = reference.history[0]!.equivalentPlasticStrain;
    let previous = Infinity;
    for (const strainTolerance of [1e-5, 1e-6, 1e-7]) {
      const s = coupon();
      const report = stepAdaptive(s, 0.1, { relativeTolerance: 0, strainTolerance });
      expect(report.method).toBe('backward-euler');
      expect(report.rejected).toBeGreaterThan(0);
      expect(report.maxError).toBeLessThanOrEqual(1);
      expect(s.displacement[6]).toBe(0.005);
      expect(s.velocity[6]).toBeCloseTo(0.05, 10);
      const error = Math.abs(s.history[0]!.equivalentPlasticStrain - alpha);
      expect(error).toBeLessThan(0.4 * previous);
      previous = error;
    }
    expect(previous).toBeLessThan(1e-6);
  });

  it('rolls back completed increments, history, time and reactions on an attempt limit and allows retry', () => {
    const s = coupon();
    s.time = 7;
    s.load[0] = 10;
    const saved = structuredClone(s),
      history = s.history;
    const error = failure(() =>
      stepAdaptive(s, 0.1, { maxStep: 0.025, maxAttempts: 1, strainTolerance: 0.01 })
    );
    expect(error.report).toMatchObject({
      reason: 'attempt-limit',
      accepted: 1,
      rejected: 0,
      elapsed: 0.025,
    });
    expect(s).toEqual(saved);
    expect(s.history).toBe(history);
    stepAdaptive(s, 0.1);
    expect(s.time).toBe(7.1);
    expect(s.previousLoad[0]).toBe(10);
    expect(plasticResponse(s).dissipated).toBeGreaterThan(plasticResponse(saved).dissipated);
  });

  it('preserves state when minimum step cannot satisfy error control or a support collapses', () => {
    const s = oscillator();
    const before = structuredClone(s);
    const error = failure(() => stepAdaptive(s, 0.5, { minStep: 0.5, relativeTolerance: 1e-8 }));
    expect(error.report.reason).toBe('minimum-step');
    expect(error.report.lastError).toBeGreaterThan(1);
    expect(s).toEqual(before);
    const beam = createPlanarBeam({
      nodes: [
        { position: [0, 0], fixed },
        { position: [1, 0], fixed, prescribed: [-1, 0, 0] },
      ],
      elements: [{ nodes: [0, 1], young: 1, area: 1, density: 1, iz: 1 }],
    });
    const original = structuredClone(beam);
    const collapse = failure(() => stepAdaptive(beam, 1, { minStep: 0.5, maxStep: 0.5 }));
    expect(collapse.report).toMatchObject({
      reason: 'minimum-step',
      accepted: 1,
      rejected: 1,
      solverFailures: 1,
    });
    expect(String(collapse.cause)).toContain('Collapsed');
    expect(beam).toEqual(original);
  });

  it('rejects invalid controls, unsupported methods and time intervals below clock resolution', () => {
    const s = oscillator();
    for (const options of [
      { maxAttempts: 1.5 },
      { minStep: 2, maxStep: 1 },
      { initialStep: 0 },
      { relativeTolerance: 1 },
      { velocityTolerance: 0 },
      { strainTolerance: NaN },
      { newton: { maxIterations: 0 } },
    ]) {
      expect(() => stepAdaptive(s, 1, options)).toThrow();
    }
    expect(() => stepAdaptive(coupon(), 1, { method: 'sdirk2' })).toThrow(/history/);
    expect(() => stepAdaptive(s, 0)).toThrow();
    s.time = 1e10;
    expect(() => stepAdaptive(s, 1e-9)).toThrow(/resolution/);
    expect(s.displacement[3]).toBe(0.1);
  });
});
