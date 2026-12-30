import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createShellTire,
  createWorld,
  addBody,
  applyForce,
  applyTorque,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  applyShellTire,
  stepShellTires,
  setKinematicTarget,
  worldPoint,
  loadScenario,
  serializeScenario,
  restoreScenario,
  snapshotScenario,
  getShellTireState,
  checksum,
  createWasmStepper,
  type ShellTire,
  type World,
} from '../src/index';
import scenario from '../../examples/shell-spindle.json' with { type: 'json' };

const dt = 0.0005;
const options = {
  segments: 8,
  widthSegments: 2,
  rimRadius: 0.2,
  height: 0.12,
  thickness: 0.012,
  density: 500,
  young: 90e6,
  poisson: 0.3,
};
const sceneText = JSON.stringify(scenario);
function drift(w: World, tire: ShellTire) {
  const { segments: n, widthSegments: m } = tire.options;
  let worst = 0;
  for (let i = 0; i < n; i++)
    for (const j of [0, m]) {
      const k = 3 * (i * (m + 1) + j);
      const x = worldPoint(w, tire.rim, tire.reference.rest.slice(k, k + 3));
      worst = Math.max(worst, Math.hypot(...x.map((v, a) => v - tire.state.positions[k + a]!)));
    }
  return worst;
}
function suspended() {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const rim = addBody(w, { type: 'dynamic', mass: 2, inertia: [0.12, 0.07, 0.07] });
  const tire = createShellTire(w, rim, options);
  return { w, rim, tire };
}

it('transmits drive torque into the bead inertia within the same interval and reacts on a stator', () => {
  const { w, rim, tire } = suspended();
  const stator = addBody(w, { type: 'dynamic', mass: 5, inertia: [0.8, 1, 1] });
  const driveTorque = 260;
  const { reports, iterations, residual } = stepShellTires(w, dt, [{ tire, stator, driveTorque }]);
  const report = reports[0]!;
  const omega = getAngularVelocity(w, rim)[0]!;
  expect(w.steps).toBe(1);
  expect(tire.state.time).toBe(dt);
  expect(iterations).toBeGreaterThan(1);
  expect(residual).toBeLessThanOrEqual(1e-9);
  expect(drift(w, tire)).toBeLessThan(1e-9);
  expect(omega).toBeGreaterThan(0);
  expect(omega).toBeLessThan((driveTorque * dt) / 0.12);
  expect(getAngularVelocity(w, stator)[0]).toBeCloseTo((-driveTorque * dt) / 0.8, 11);
  expect(omega * 0.12).toBeCloseTo(dt * (driveTorque + report.torque[0]!), 10);
  expect(report.driveWork).toBeCloseTo(
    0.5 * dt * driveTorque * (omega + (driveTorque * dt) / 0.8),
    10
  );
}, 120000);

it('couples multiple spindles against one dynamic stator and preserves pre-applied loads', () => {
  const { w, rim, tire } = suspended();
  const other = addBody(w, {
    type: 'dynamic',
    mass: 2,
    position: [2, 0, 0],
    inertia: [0.12, 0.07, 0.07],
  });
  const tire2 = createShellTire(w, other, options);
  const stator = addBody(w, { type: 'dynamic', mass: 5, inertia: [0.8, 1, 1] });
  applyTorque(w, stator, [10, 0, 0]);
  const r = stepShellTires(
    w,
    dt,
    [
      { tire, stator, driveTorque: 40 },
      { tire: tire2, stator, driveTorque: -40 },
    ],
    { advance: createWasmStepper() }
  );
  expect(r.reports).toHaveLength(2);
  expect(w.steps).toBe(1);
  expect(getAngularVelocity(w, rim)[0]).toBeCloseTo(-getAngularVelocity(w, other)[0]!, 8);
  expect(getAngularVelocity(w, stator)[0]).toBeCloseTo((10 * dt) / 0.8, 10);
  expect(drift(w, tire2)).toBeLessThan(1e-9);
}, 120000);

it('does not publish unconverged, malformed or interrupted spindle trials', () => {
  const { w, tire, rim } = suspended();
  applyForce(w, rim, [100, 0, 0]);
  const before = checksum(w),
    state = getShellTireState(tire);
  expect(() => stepShellTires(w, dt, [{ tire, driveTorque: 40 }], { maxIterations: 1 })).toThrow(
    /converge/
  );
  expect(() =>
    stepShellTires(w, dt, [{ tire }], {
      advance: () => {
        throw new Error('test failed step');
      },
    })
  ).toThrow(/failed step/);
  expect(() => stepShellTires(w, dt, [{ tire }], { advance: () => {} })).toThrow(/synchronous/);
  expect(() => stepShellTires(w, dt, [{ tire }, { tire }])).toThrow(/duplicate/);
  expect(() => stepShellTires(w, dt, [{ tire, stator: rim }])).toThrow(/stator/);
  expect(() => stepShellTires(w, dt, [{ tire }], { tolerance: 0 })).toThrow();
  expect(() => stepShellTires(w, dt, [{ tire, driveTorque: NaN }])).toThrow();
  expect(checksum(w)).toEqual(before);
  expect(getShellTireState(tire)).toEqual(state);
}, 120000);

it('converges to the pressure integral on a torus and preserves the load as the structural mesh changes', () => {
  // A rigid torus truncated by a horizontal plane at distance d. Integrate over
  // the circumferential contact angle analytically, then across the width.
  const d = 0.316,
    K = 3e7,
    h = options.height,
    R = options.rimRadius,
    N = 4096;
  const limit = Math.acos((d - R) / h);
  let reference = 0;
  for (let i = 0; i < N; i++) {
    const r = R + h * Math.cos((limit * (i + 0.5)) / N),
      alpha = Math.acos(d / r);
    reference += (4 * h * K * r * (r * Math.sin(alpha) - d * alpha) * limit) / N;
  }
  expect(reference).toBeCloseTo(295.75715, 4);
  function estimate(n: number, m: number, nu: number, nv: number) {
    const scene = loadScenario(sceneText, 'json');
    const tire = createShellTire(scene.world, scene.bodies.get('rim')!, {
      ...options,
      segments: n,
      widthSegments: m,
      contact: {
        distribution: 'area',
        samples: nu / n,
        widthSamples: nv / m,
        stiffness: K,
        damping: 0,
        friction: 0.7,
        slipSpeed: 0.3,
      },
    });
    const report = applyShellTire(scene.world, tire, dt);
    let support = 0;
    for (const c of report.contacts) {
      expect(c.area).toBeGreaterThan(0);
      expect(c.widthFraction).toBeGreaterThan(0);
      expect(c.normalForce).toBeCloseTo(c.depth * K * c.area!, 9);
      support += c.normalForce;
    }
    return support;
  }
  const coarse = estimate(8, 2, 32, 8),
    middle = estimate(8, 2, 64, 16),
    fine = estimate(8, 2, 128, 32);
  expect(Math.abs(coarse - reference)).toBeGreaterThan(200);
  expect(Math.abs(middle - reference)).toBeLessThan(27);
  expect(Math.abs(fine - reference)).toBeLessThan(2.1);
  expect(estimate(16, 4, 64, 16)).toBeCloseTo(middle, 8);
}, 240000);

it('restarts the rolling road solve from a version 1 JSON or YAML checkpoint', () => {
  const original = loadScenario(sceneText, 'json');
  const scene = loadScenario(serializeScenario(original.scenario, 'yaml'), 'yaml');
  function run(s: typeof scene) {
    const tire = s.shellTires.get('tread')!;
    applyForce(s.world, tire.rim, [0, -260, 0]);
    const report = stepShellTires(s.world, dt, [{ tire, driveTorque: 260 }]);
    expect(report.reports[0]!.contacts.length).toBeGreaterThan(0);
    return [report, checksum(s.world), getPosition(s.world, tire.rim), getShellTireState(tire)];
  }
  run(scene);
  const copy = restoreScenario(snapshotScenario(scene));
  expect(run(scene)).toEqual(run(copy));
  expect(getLinearVelocity(copy.world, copy.bodies.get('rim')!)[2]).not.toBe(0.85);
}, 180000);

it('compares free spindle acceleration, tread slip and braking to Chrono bead constraints', () => {
  const frames = readFileSync(
    new URL('./fixtures/chrono-shell-spindle.csv', import.meta.url),
    'utf8'
  )
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
  expect(frames).toHaveLength(40);
  const expected = frames.filter((row) => row[0] === 8 && row[2] === 8 && row[3] === 1);
  expect(expected).toHaveLength(8);
  const scene = loadScenario(sceneText, 'json');
  const tire = scene.shellTires.get('tread')!;
  const w = scene.world;
  for (const r of expected) {
    applyForce(w, tire.rim, [0, -260, 0]);
    const result = stepShellTires(w, dt, [{ tire, driveTorque: r[5]! }], { tolerance: 2e-10 });
    const report = result.reports[0]!;
    expect(report.contacts).toHaveLength(r[6]!);
    const area = report.contacts.reduce((sum, c) => sum + c.area!, 0);
    const traction = report.contacts.reduce((sum, c) => sum + c.force[2]!, 0);
    const support = report.contacts.reduce((sum, c) => sum + c.normalForce, 0);
    const power = report.contacts.reduce((sum, c) => sum + c.slipPower, 0);
    const p = getPosition(w, tire.rim),
      v = getLinearVelocity(w, tire.rim);
    const crown = 19;
    const actual = [
      area,
      traction,
      support,
      power,
      p[2],
      p[1],
      v[2],
      v[1],
      getAngularVelocity(w, tire.rim)[0],
      tire.state.positions[crown * 3 + 2],
      tire.state.positions[crown * 3 + 1],
      tire.state.velocities[crown * 6 + 2],
      tire.state.velocities[crown * 6 + 1],
    ];
    const upper = [
      1e-12, 0.16, 0.004, 0.04, 8e-8, 2e-9, 6e-5, 2e-6, 0.0011, 7e-7, 2e-8, 0.00026, 8e-6,
    ];
    for (const [i, bound] of upper.entries())
      expect(Math.abs(actual[i]! - r[i + 7]!), 'step ' + r[4] + ' field ' + (i + 7)).toBeLessThan(
        bound
      );
    expect(drift(w, tire)).toBeLessThan(2e-10);
    expect(Math.sign(report.driveWork)).toBe(Math.sign(r[5]!));
    if (r[4] === 1) expect(traction).toBeLessThan(-100);
    if (r[4] === 5) expect(traction).toBeGreaterThan(100);
  }
}, 240000);

it('measures drive work relative to a position-driven stator', () => {
  const { w, tire, rim } = suspended();
  const stator = addBody(w, { type: 'kinematic-position' });
  const angle = 2 * dt;
  setKinematicTarget(w, stator, [0, 0, 0], [Math.cos(angle / 2), Math.sin(angle / 2), 0, 0]);
  const result = stepShellTires(w, dt, [{ tire, stator, driveTorque: 40 }]);
  const mean = getAngularVelocity(w, rim)[0]! / 2;
  expect(result.reports[0]!.driveWork).toBeCloseTo(40 * dt * (mean - 2), 10);
}, 120000);
