import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  AdaptiveStepError,
  SparseSolveError,
  createSpatialBeam,
  createSparseSpatialBeam,
  createSpatialShell,
  createSparseSpatialShell,
  solveSparseSpatialShell,
  solveSpatialShell,
  solveSpatialBeam,
  spatialBeamRotation,
  spatialShellRotation,
  sparseSpatialShellResponse,
  spatialShellResponse,
  stepAdaptive,
  stepSpatialBeam,
  loadContinuum,
  serializeContinuum,
  type SpatialBeamOptions,
  type SpatialShellOptions,
} from '../src/continuum';
import { quaternionFromAxisAngle } from '@danielsimonjr/mathts-functions';

const clamp = [true, true, true, true, true, true],
  shaft = [true, true, true, false, true, true];
const section = {
  area: 1,
  density: 1,
  young: 1000,
  shear: 400,
  iy: 0.002,
  iz: 0.001,
  torsion: 0.003,
  up: [0, 1, 0],
};
const norm = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Math.hypot(...Array.from(a, (x, i) => x - b[i]!));
function failure(fn: () => void) {
  try {
    fn();
  } catch (e) {
    if (e instanceof AdaptiveStepError) return e;
    throw e;
  }
  throw Error('Expected step rejection');
}
function rotor(): SpatialBeamOptions {
  return {
    nodes: [
      { position: [0, 0, 0], fixed: clamp },
      {
        position: [1, 0, 0],
        fixed: [true, true, true, false, false, false],
        localTorque: [0, 1.5, 0],
      },
    ],
    elements: [{ ...section, nodes: [0, 1], iy: 1, iz: 1, young: 1e-12, shear: 1e-12 }],
  };
}

describe('adaptive spatial rotations', () => {
  it('achieves second and first order accuracy for noncommuting rotations under a follower moment', () => {
    // Spherical inertia 1. A vanishingly soft member leaves body angular
    // velocity (1.7, 1.5t, 0). Integrate q' = q (0, ω_body) / 2 to t=1.
    // Independent SciPy DOP853 and RK45 agree to 5e-15.
    const exact = [0.5996586043162129, 0.7255521096986709, 0.3233930745564574, 0.09695676206565061];
    for (const method of ['sdirk2', 'backward-euler'] as const) {
      let last = 0;
      for (const n of [4, 8, 16]) {
        const s = createSpatialBeam(rotor());
        s.velocity[9] = 1.7;
        const r = stepAdaptive(s, 1, {
          method,
          maxStep: 1 / n,
          displacementTolerance: 1,
          velocityTolerance: 1,
        });
        expect(r.accepted).toBe(n);
        expect(r.rejected).toBe(0);
        expect(r.solves).toBe(n * (method === 'sdirk2' ? 6 : 3));
        const error = norm(s.rotation.slice(4), exact);
        if (last) expect(Math.log2(last / error)).toBeCloseTo(method === 'sdirk2' ? 2 : 1, 1);
        last = error;
      }
    }
  });
  it('measures the geodesic arc between a full and two half steps and commits the latter', () => {
    const setup = () => {
      const s = createSpatialBeam(rotor());
      const q = quaternionFromAxisAngle([1, 0, 0], 3.13);
      s.rotation.set(q, 0);
      s.rotation.set(q, 4);
      s.previousTarget[3] = s.prescribed[3] = 3.13;
      s.velocity[9] = 1.7;
      return s;
    };
    const coarse = setup(),
      fine = setup(),
      s = setup();
    stepSpatialBeam(coarse, 0.05);
    stepSpatialBeam(fine, 0.05, { steps: 2 });
    const dot = fine.rotation.slice(4).reduce((sum, v, i) => sum + v * coarse.rotation[i + 4]!, 0);
    const arc = 2 * Math.acos(Math.abs(dot));
    const r = stepAdaptive(s, 0.05, {
      method: 'backward-euler',
      relativeTolerance: 0,
      angularVelocityTolerance: 100,
      rotationTolerance: 0.01,
    });
    expect(r.accepted).toBe(1);
    expect(r.maxError).toBeCloseTo(arc / 0.01, 9);
    expect(s.rotation).toEqual(fine.rotation);
    expect(s.velocity).toEqual(fine.velocity);
    expect(s.reaction).toEqual(fine.reaction);
  });
  it('preserves quaternion sign equivalence across repeated principal branch cuts and rejects excessive spin', () => {
    const options = {
      nodes: [
        { position: [0, 0, 0], fixed: shaft },
        { position: [1, 0, 0], fixed: shaft },
      ],
      elements: [{ ...section, nodes: [0, 1] }],
    };
    const s = createSparseSpatialBeam(options);
    s.rotation[4] = -1;
    s.velocity[3] = s.velocity[9] = 28;
    const { rotation, velocity } = s;
    const report = stepAdaptive(s, 1, { newton: { linear: { ordering: 'MMD_AT_PLUS_A' } } });
    expect(report.rejected).toBeGreaterThan(0);
    expect(report.maxAcceptedStep * 28).toBeLessThan(Math.PI);
    expect(s.rotation).toBe(rotation);
    expect(s.velocity).toBe(velocity);
    expect(s.time).toBe(1);
    for (const i of [0, 1]) {
      expect(s.velocity[6 * i + 3]).toBeCloseTo(28, 8);
      expect(spatialBeamRotation(s, i)[0]).toBeCloseTo(28 - 8 * Math.PI, 9);
    }
  });
  it('uses the whole prescribed rotation-vector and displacement ramp, including the second call', () => {
    const s = createSpatialBeam({
      nodes: [
        { position: [0, 0, 0], fixed: clamp },
        { position: [1, 0, 0], fixed: clamp },
      ],
      elements: [{ ...section, nodes: [0, 1] }],
    });
    for (const [x, angle, rate] of [
      [0.2, 4 * Math.PI, 4 * Math.PI],
      [0.4, 4 * Math.PI + 0.3, 0.3],
    ] as const) {
      for (const i of [0, 6]) s.prescribed.set([x, 0, 0, angle, 0, 0], i);
      const r = stepAdaptive(s, 1);
      if (x === 0.2) expect(r.rejected).toBeGreaterThan(0);
      expect(s.previousTarget).toEqual(s.prescribed);
      expect(s.displacement[3]).toBeCloseTo(x, 12);
      expect(s.velocity[6]).toBeCloseTo(0.2, 10);
      expect(s.velocity[9]).toBeCloseTo(rate, 10);
      expect(spatialBeamRotation(s, 0)[0]).toBeCloseTo(angle - 4 * Math.PI, 10);
    }
  });
  it('controls the angular velocity of a support when the prescribed rotation axis changes', () => {
    const s = createSpatialBeam({
      nodes: [
        { position: [0, 0, 0], fixed: clamp },
        { position: [1, 0, 0], fixed: clamp },
      ],
      elements: [{ ...section, nodes: [0, 1] }],
    });
    s.prescribed[3] = s.prescribed[9] = 0.5;
    solveSpatialBeam(s);
    s.prescribed.fill(0);
    s.prescribed[4] = s.prescribed[10] = 0.5;
    const r = stepAdaptive(s, 1, { relativeTolerance: 0, angularVelocityTolerance: 0.0001 });
    // Left Jacobian of Exp at (0,0.5,0) applied to (-0.5,0.5,0).
    expect(r.rejected).toBeGreaterThan(0);
    expect(norm(s.velocity.slice(3, 6), [-Math.sin(0.5), 0.5, 1 - Math.cos(0.5)])).toBeLessThan(
      0.00014
    );
    expect(s.previousTarget).toEqual(s.prescribed);
  });
  it('rejects a sparse factor correction that fails the residual check without changing state', () => {
    const s = loadContinuum(
      example('spatial-beam.yaml').replace('type: spatial-beam', 'type: sparse-spatial-beam'),
      'yaml'
    );
    if (s.type !== 'sparse-spatial-beam') throw Error();
    const initial = structuredClone(s);
    const e = failure(() =>
      stepAdaptive(s, 0.02, {
        minStep: 0.02,
        newton: { linear: { relativeTolerance: 0, absoluteTolerance: 1e-24, maxRefinements: 0 } },
      })
    );
    expect(e.report.solverFailures).toBe(1);
    expect(e.report.reason).toBe('minimum-step');
    expect(e.cause).toBeInstanceOf(SparseSolveError);
    expect(s).toEqual(initial);
  });
  it('recovers from Newton failure and preserves all pose and load history on an exhausted retry budget', () => {
    const s = createSparseSpatialBeam(rotor());
    s.velocity[9] = 1.7;
    s.prescribed[1] = 0.001;
    s.load[6] = 1;
    const initial = structuredClone(s);
    const r = failure(() =>
      stepAdaptive(s, 0.4, {
        initialStep: 0.01,
        maxAttempts: 1,
        displacementTolerance: 1,
        velocityTolerance: 1,
      })
    );
    expect(r.report.accepted).toBe(1);
    expect(s).toEqual(initial);
    const retry = stepAdaptive(s, 0.4, { newton: { maxIterations: 2 }, relativeTolerance: 0.01 });
    expect(retry.solverFailures).toBeGreaterThan(0);
    expect(s.previousTorque).toEqual(s.localTorque);
    expect(s.previousLoad).toEqual(s.load);
    expect(s.previousTarget).toEqual(s.prescribed);
    for (const opts of [
      { rotationTolerance: 0 },
      { angularVelocityTolerance: NaN },
      { newton: { linear: { maxRefinements: -1 } } },
    ]) {
      expect(() => stepAdaptive(s, 0.1, opts)).toThrow();
    }
  });
});

const material = { thickness: 0.1, young: 60000, poisson: 0, density: 1 };
function coupon(force?: number): SpatialShellOptions {
  return {
    nodes: [0, 0.1].flatMap((z) =>
      [
        [0, 0],
        [1, 0],
        [1, 0.2],
        [0, 0.2],
      ].map((xy) => ({
        position: [...xy, z],
        ...(force === undefined
          ? { fixed: clamp }
          : { load: [0, 0, (z ? force : -force) / 4, 0, 0, 0] }),
      }))
    ),
    elements: [
      { nodes: [0, 1, 2, 3], ...material },
      { nodes: [4, 5, 6, 7], ...material },
    ],
    interfaces: [
      {
        lower: 0,
        upper: 1,
        normalStiffness: 10000,
        shearStiffness: 100,
        strength: 100,
        fractureEnergy: 2.5,
      },
    ],
  };
}
describe('adaptive cohesive shells', () => {
  it('locates a transient opening maximum between imposed endpoints, including when there are no free coordinates', () => {
    for (const s of [createSpatialShell(coupon()), createSparseSpatialShell(coupon())]) {
      // Separation of midsurfaces is fixed in the direction of the midpoint normal.
      for (let i = 4; i < 8; i++)
        s.prescribed.set([0, -0.113 * Math.sin(0.3), 0.113 * Math.cos(0.3) - 0.1], 6 * i);
      if (s.type === 'spatial-shell') solveSpatialShell(s);
      else solveSparseSpatialShell(s);
      for (let i = 0; i < 8; i++) s.prescribed[6 * i + 3] = 0.6;
      expect(s.separationHistory[0]).toBeLessThan(0.01);
      expect(() => stepAdaptive(s, 1, { method: 'sdirk2' })).toThrow(/Cohesive/);
      const saved = structuredClone(s);
      const failed = failure(() =>
        stepAdaptive(s, 1, {
          minStep: 1,
          relativeTolerance: 0,
          separationTolerance: 1,
          damageTolerance: 0.001,
        })
      );
      expect(failed.report.lastError).toBeCloseTo(15 / 52 / 0.001, 9);
      expect(s).toEqual(saved);
      const { separationHistory } = s;
      const r = stepAdaptive(s, 1, { relativeTolerance: 0 });
      expect(r.method).toBe('backward-euler');
      expect(r.rejected).toBeGreaterThan(0);
      expect(r.maxError).toBeLessThanOrEqual(1);
      expect(s.separationHistory).toBe(separationHistory);
      const trial =
        s.type === 'spatial-shell' ? spatialShellResponse(s) : sparseSpatialShellResponse(s);
      for (const point of trial.interfaces[0]!.points) {
        expect(point.opening).toBeLessThan(0.01);
        expect(point.peak).toBeCloseTo(0.013, 8);
        expect(point.damage).toBeCloseTo(15 / 52, 6);
      }
    }
  });
  it('resolves the exact bilinear opening trajectory more accurately under tighter tolerances', () => {
    // Symmetric forces of 14 N each over 0.2 m². The elastic relative mode
    // reaches a gap of 1 cm with speed sqrt(8), then accelerates on the
    // descending traction branch z" = 50000 (z − 0.022).
    const ty = Math.acos(-3 / 7) / Math.sqrt(200000);
    const omega = Math.sqrt(50000),
      angle = omega * (0.008 - ty);
    const exact = 0.022 - 0.012 * Math.cosh(angle) + (Math.sqrt(8) / omega) * Math.sinh(angle);
    let previous = Infinity;
    for (const factor of [1, 0.25, 0.0625]) {
      const s = createSparseSpatialShell(coupon(14));
      const r = stepAdaptive(s, 0.008, {
        relativeTolerance: 0.01 * factor,
        displacementTolerance: 0.0001 * factor,
        velocityTolerance: 0.01 * factor,
        separationTolerance: 0.0001 * factor,
        damageTolerance: 0.02 * factor,
      });
      const error = Math.abs(s.separationHistory[0]! - exact);
      expect(error).toBeLessThan(0.56 * previous);
      previous = error;
      expect(r.rejected).toBeGreaterThan(0);
      expect(s.displacement[2]! + s.displacement[14]!).toBeCloseTo(0, 10);
      expect(sparseSpatialShellResponse(s).dissipated).toBeGreaterThan(0);
    }
    expect(previous).toBeLessThan(0.00051);
  }, 30000);
  it('rolls back converged separation, pressure and support history after later trials fail', () => {
    const s = createSparseSpatialShell(coupon());
    s.time = 2;
    for (let i = 4; i < 8; i++) s.prescribed[6 * i + 2] = 0.04;
    s.pressure.fill(13);
    const snapshot = structuredClone(s);
    const r = failure(() => stepAdaptive(s, 1, { maxStep: 0.5, maxAttempts: 1 }));
    expect(r.report).toMatchObject({
      accepted: 1,
      rejected: 0,
      elapsed: 0.5,
      reason: 'attempt-limit',
    });
    expect(s).toEqual(snapshot);
    stepAdaptive(s, 1);
    expect(s.separationHistory[0]).toBeCloseTo(0.04, 12);
    expect(s.previousPressure).toEqual(s.pressure);
    expect(s.previousTarget).toEqual(s.prescribed);
    expect(s.time).toBe(3);
  });
});
const example = (file: string) =>
  readFileSync(new URL('../../examples/' + file, import.meta.url), 'utf8');
describe('adaptive comparison with independent Project Chrono 10 measurements', () => {
  it('converges on all four exact torsion modes towards the refined native Euler beam trajectory', () => {
    // Lumped chain with a half-mass tip. c = 20 m/s and T = 0.3 N m.
    let angle = 0,
      rate = 0;
    for (let j = 0; j < 4; j++) {
      const omega = 160 * Math.sin(((2 * j + 1) * Math.PI) / 16);
      angle += (200 * (1 - Math.cos(0.02 * omega))) / omega ** 2;
      rate += (200 * Math.sin(0.02 * omega)) / omega;
    }
    const native = 0.10678407598138671; // 5120 implicit Euler steps to 20 ms.
    const refined = 0.10675410161731161; // 1280 steps.
    expect(Math.abs((4 * native - refined) / 3 - angle)).toBeLessThan(2e-8);
    let last = Infinity;
    for (const relativeTolerance of [0.01, 0.001, 0.0001]) {
      const s = loadContinuum(example('spatial-beam.yaml'), 'yaml');
      if (s.type !== 'spatial-beam') throw Error();
      s.load.fill(0);
      const r = stepAdaptive(s, 0.02, { relativeTolerance });
      expect(r.method).toBe('sdirk2');
      expect(r.rejected).toBeGreaterThan(0);
      const tip = spatialBeamRotation(s, 4)[0]!;
      const e = Math.hypot(tip - angle, (s.velocity[27]! - rate) / 160);
      expect(e).toBeLessThan(0.5 * last);
      last = e;
      if (relativeTolerance === 0.0001) {
        expect(Math.abs(tip - angle)).toBeLessThan(2.6e-6);
        expect(Math.abs(tip - native)).toBeLessThan(7.6e-6);
      }
    }
  }, 20000);
  it('compares dense and sparse beams under combined world force and rotating torque', () => {
    const options: SpatialBeamOptions = {
      nodes: Array.from({ length: 5 }, (_, i) => ({
        position: [i / 4, 0, 0],
        fixed: new Array<boolean>(6).fill(!i),
      })),
      elements: Array.from({ length: 4 }, (_, i) => ({ ...section, nodes: [i, i + 1] })),
    };
    const s = loadContinuum(
      serializeContinuum({ version: 1, type: 'sparse-spatial-beam', options })
    );
    const d = loadContinuum(example('spatial-beam.yaml'), 'yaml');
    if (s.type !== 'sparse-spatial-beam' || d.type !== 'spatial-beam') throw Error();
    s.localTorque.set(d.localTorque);
    s.load.set(d.load);
    stepAdaptive(s, 0.02, {
      relativeTolerance: 0.001,
      newton: { linear: { ordering: 'NATURAL' } },
    });
    stepAdaptive(d, 0.02, { relativeTolerance: 0.001 });
    expect(norm(s.rotation, d.rotation)).toBeLessThan(1e-10);
    expect(norm(s.displacement, d.displacement)).toBeLessThan(1e-10);
    expect(norm(s.velocity, d.velocity)).toBeLessThan(1e-8);
    const p = [-1.7376238594657423e-6, -0.0014693051833729975, 0.0010803660533971464];
    const r = [0.1067843369486299, -0.005054615448611839, -0.006702169671598746];
    expect(norm(s.displacement.slice(-3), p)).toBeLessThan(0.000046);
    expect(norm(spatialBeamRotation(s, 4), r)).toBeLessThan(0.000665);
  }, 20000);
  it('runs the JSON cantilever strip against the 2560-step native Reissner result', () => {
    const s = loadContinuum(example('sparse-spatial-shell.json'));
    if (s.type !== 'sparse-spatial-shell') throw Error();
    const r = stepAdaptive(s, 0.01, { relativeTolerance: 0.01 });
    expect(r.method).toBe('sdirk2');
    expect(r.rejected).toBeGreaterThan(0);
    expect(r.maxError).toBeLessThanOrEqual(1);
    expect(Math.abs(s.displacement.at(-1)! - 0.015405215666404471)).toBeLessThan(0.000152);
    expect(Math.abs(spatialShellRotation(s, 9)[1]! + 0.05374962766242282)).toBeLessThan(0.00043);
  }, 30000);
  it('maintains equivalent follower pressure histories on the dense and sparse curved panel', () => {
    const source = example('curved-shell.yaml');
    const s = loadContinuum(
      source.replace('type: spatial-shell', 'type: sparse-spatial-shell'),
      'yaml'
    );
    const d = loadContinuum(source, 'yaml');
    if (s.type !== 'sparse-spatial-shell' || d.type !== 'spatial-shell') throw Error();
    for (const m of [s, d]) {
      stepAdaptive(m, 0.003, { relativeTolerance: 0.01 });
      expect(m.previousPressure).toEqual(m.pressure);
      expect(m.displacement[5]).toBeGreaterThan(0);
      m.pressure.fill(0);
      stepAdaptive(m, 0.001, { relativeTolerance: 0.01 });
      expect(m.previousPressure[0]).toBe(0);
    }
    expect(norm(s.displacement, d.displacement)).toBeLessThan(1e-10);
    expect(norm(s.velocity, d.velocity)).toBeLessThan(1e-8);
    expect(norm(s.reaction, d.reaction)).toBeLessThan(1e-8);
  }, 20000);
});
