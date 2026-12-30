import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import document from '../../examples/vehicle-telescope.json' with { type: 'json' };
import {
  addBody,
  applyVehicle,
  applyVehicleHandwheelLoad,
  bodyCount,
  checksum,
  createVehicle,
  createWasmStepper,
  createWorld,
  detachVehicleSuspension,
  getAngularVelocity,
  getLinearVelocity,
  getMass,
  getPosition,
  getVehicleSteeringState,
  isBodyEnabled,
  loadScenario,
  removeJoint,
  restoreScenario,
  serializeScenario,
  setAxisLocks,
  setJointServo,
  setVehicleEnabled,
  setVehicleSteering,
  setVehicleTelescopeLength,
  snapshotScenario,
  step,
  type LoadedScenario,
  type VehicleOptions,
} from '../src/index';

const dt = 0.001;
const ordinary = document.controllers[0]!.options as unknown as VehicleOptions;
const reference = readFileSync(new URL('./fixtures/chrono-telescope.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const column = (doc: typeof document) => doc.controllers[0]!.options.suspension.steering.column;
function car(s: LoadedScenario) {
  const entry = s.controllers.get('controller');
  if (entry?.type !== 'wheeled') throw Error('missing vehicle');
  return entry.vehicle;
}

function bench({ leading = false, locked = true, narrow = false } = {}) {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 96 } });
  const chassis = addBody(w, { type: 'dynamic', mass: 1200, inertia: [800, 1500, 600] });
  if (locked) setAxisLocks(w, chassis, { translation: [true, true, true], rotation: true });
  const s = ordinary.suspension!,
    r = s.steering!;
  const { cardan: _cardan, assist: _assist, ...col } = r.column!;
  const { stops: _stops, ...slide } = col.telescope!;
  const v = createVehicle(w, chassis, {
    ...ordinary,
    restLength: 0.302,
    suspension: {
      ...s,
      steering: {
        ...r,
        ...(leading && { mount: [0, 0.15], arm: [-0.085, 0, 0.15] }),
        column: {
          ...col,
          backlash: 0.002,
          ...(narrow && { telescope: { ...slide, limits: [0.119, 0.121] } }),
        },
      },
    },
  });
  const c = v.rack!.column!;
  setJointServo(w, c.driverJoint, 0, 28, 1.1, 0);
  return { w, v, c };
}

for (const leading of [false, true]) {
  it(
    'balances axial work and steering torque on a ' + (leading ? 'leading' : 'trailing') + ' rack',
    () => {
      const { w, v, c } = bench({ leading });
      applyVehicleHandwheelLoad(w, v, { pull: 220, torque: 2 });
      (leading ? createWasmStepper() : step)(w, dt);
      const state = getVehicleSteeringState(w, v),
        b = state.column!,
        t = b.telescope!;
      const speed = (220 * dt) / (2 + 120 * dt + 10000 * dt ** 2);
      expect(t.length).toBeCloseTo(0.12 + speed * dt, 11);
      expect(t.speed).toBeCloseTo(speed, 10);
      expect(t.force + 220).toBeCloseTo((2 * t.speed) / dt, 8);
      expect(t.force).toBeCloseTo(t.springForce, 10);
      expect(t.dampingPower).toBeCloseTo(120 * speed ** 2, 9);
      // The first backward Euler step loses an extra quadratic increment.
      expect(220 * speed * dt).toBeCloseTo(
        2 * (speed ** 2 + t.elasticEnergy) + dt * t.dampingPower,
        10
      );
      expect(b.speed).toBeGreaterThan(0);
      expect(getAngularVelocity(w, c.handwheel)[2]!).toBeCloseTo((leading ? 1 : -1) * b.speed, 6);
      expect(2 + t.torque).toBeCloseTo((0.04 * b.speed) / dt, 5);
      expect(-t.torque - b.barTorque).toBeCloseTo((0.004 * b.speed) / dt, 5);
      expect(b.barTorque).toBeCloseTo((0.008 * state.pinionSpeed) / dt, 5);
      expect(b.driverTorque).toBe(0);
      expect(getPosition(w, c.handwheel)[2]! - getPosition(w, t.sleeve)[2]!).toBeCloseTo(
        -t.length,
        12
      );
    },
    30000
  );
}

it('stops excess travel in both directions and releases under the spring load', () => {
  for (const sign of [-1, 1]) {
    const { w, v } = bench({ narrow: true });
    applyVehicleHandwheelLoad(w, v, { pull: sign * 4000 });
    step(w, dt);
    const t = getVehicleSteeringState(w, v).column!.telescope!;
    expect(t.length).toBeCloseTo(0.12 + sign * 0.001, 9);
    expect(t.stopForce * sign).toBeLessThan(-1500);
    expect(t.force).toBeCloseTo(t.springForce + t.stopForce, 9);
    expect(t.stops).toBeUndefined();
    step(w, dt);
    step(w, dt);
    const r = getVehicleSteeringState(w, v).column!.telescope!;
    expect(r.speed * sign).toBeLessThan(0);
    expect(r.stopForce).toBeCloseTo(0, 8);
  }
}, 30000);

it('loads the seat at the handwheel point and preserves linear and angular momentum', () => {
  const { w, v, c } = bench({ locked: false });
  const bodies = [
    v.chassis,
    ...v.struts!.map((s) => s.body),
    v.rack!.body,
    c.pinion,
    c.handwheel,
    c.telescope!.sleeve,
  ];
  const inertias = [
    [800, 1500, 600],
    ...v.struts!.map(() => [2, 1.5, 1.2]),
    [0.1, 0.45, 0.45],
    [0.005, 0.005, 0.008],
    [0.025, 0.025, 0.04],
    [0.006, 0.006, 0.004],
  ];
  expect(bodyCount(w)).toBe(bodies.length);
  applyVehicleHandwheelLoad(w, v, { pull: 250, torque: -7 });
  step(w, dt);
  // All initial principal axes are world-aligned. Use entering inertia and
  // the accepted velocity for the angular impulse over this first step.
  for (let k = 0; k < 3; k++) {
    let linear = 0,
      angular = 0;
    const a = (k + 1) % 3,
      b = (k + 2) % 3;
    for (const [i, body] of bodies.entries()) {
      const r = getPosition(w, body),
        u = getLinearVelocity(w, body),
        m = getMass(w, body);
      linear += m * u[k]!;
      angular +=
        m * (r[a]! * u[b]! - r[b]! * u[a]!) + inertias[i]![k]! * getAngularVelocity(w, body)[k]!;
    }
    expect(linear).toBeCloseTo(0, 10);
    expect(angular).toBeCloseTo(0, 10);
  }
});

it('checks the native sliding forces, buffers and spin equality through the complete reversal', () => {
  expect(reference).toHaveLength(52);
  for (const row of reference) {
    const target = row[2]! <= 150 ? 0.154 : row[2]! <= 350 ? 0.09 : 0.12;
    const length = row[24]!;
    const curve = column(document).telescope.stops;
    const { length: zero, curve: points } = length < 0.12 ? curve.bump : curve.rebound;
    const d = length < 0.12 ? zero - length : length - zero;
    const y = points.findIndex((p) => p[0]! >= d);
    const a = points[y - 1],
      b = points[y];
    const stop =
      d <= 0
        ? 0
        : a && b
          ? a[1]! + ((d - a[0]!) * (b[1]! - a[1]!)) / (b[0]! - a[0]!)
          : points.at(-1)![1]!;
    expect(row[27]!).toBeCloseTo(length < 0.12 ? stop : -stop, 9);
    expect(row[26]!).toBeCloseTo(10000 * (target - length) - 120 * row[25]! + row[27]!, 9);
    expect(row[28]!).toBeCloseTo(row[19]!, 10);
  }
});

// The external reproduction covers 500 ms. Replay through the rebound
// buffer here, checking upper shaft, spline and steering rack dynamics.
for (const mode of [0, 2]) {
  it(
    'matches native Chrono during a loaded steering and reach change, mode ' + mode,
    () => {
      const doc = structuredClone(document);
      if (!mode) Reflect.deleteProperty(column(doc).cardan, 'intermediate');
      const s = loadScenario(JSON.stringify(doc), 'json'),
        v = car(s),
        w = s.world;
      const expected = reference.filter((r) => r[0] === mode && r[2]! <= 40);
      expect(expected).toHaveLength(3);
      const advance = mode === 0 ? step : createWasmStepper();
      setVehicleTelescopeLength(w, v, 0.154);
      for (let j = 1; j <= 40; j++) {
        applyVehicleHandwheelLoad(w, v, { pull: 220, torque: -2 });
        applyVehicle(
          w,
          v,
          { gear: 1, throttle: 0.75, brake: 0, steering: (0.65 * 0.02) / Math.abs(v.rack!.travel) },
          dt
        );
        advance(w, dt);
        if (j !== expected[0]?.[2]) continue;
        const f = expected.shift()!,
          read = getVehicleSteeringState(w, v),
          c = read.column!,
          t = c.telescope!;
        expect(Math.abs(t.length - f[24]!)).toBeLessThan(0.00001);
        expect(Math.abs(t.speed - f[25]!)).toBeLessThan(0.001);
        expect(Math.abs(t.force - f[26]!)).toBeLessThan(0.5);
        expect(Math.abs(t.stops!.force - f[27]!)).toBeLessThan(0.5);
        expect(Math.abs(t.torque - f[29]!)).toBeLessThan(0.04);
        expect(Math.abs(c.speed - f[28]!)).toBeLessThan(0.015);
        expect(Math.abs(c.barTorque - f[15]!)).toBeLessThan(0.02);
        expect(Math.abs(read.position - f[11]!)).toBeLessThan(0.00002);
        expect(t.target).toBe(0.154);
        if (j === 40) {
          expect(t.stops!.engaged).toBe('rebound');
          expect(t.stops!.elasticEnergy).toBeGreaterThan(0);
          expect(t.elasticEnergy).toBeCloseTo(
            5000 * (0.154 - t.length) ** 2 + t.stops!.elasticEnergy,
            9
          );
        }
      }
      expect(expected).toHaveLength(0);
    },
    120000
  );
}

it('keeps live reach, loads and the rotating sleeve through YAML, restart, pause and detach', () => {
  const a = loadScenario(JSON.stringify(document), 'json');
  const s = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  const { world: w } = s,
    v = car(s),
    c = v.rack!.column!,
    t = c.telescope!;
  setVehicleTelescopeLength(w, v, 0.152);
  setVehicleSteering(w, v, -0.25);
  step(w, dt);
  applyVehicleHandwheelLoad(w, v, { pull: -160, torque: 1.5 });
  const saved = restoreScenario(snapshotScenario(s));
  const live = getVehicleSteeringState(w, v);
  expect(live.column!.telescope!.target).toBe(0.152);
  expect(getVehicleSteeringState(saved.world, car(saved))).toEqual(live);
  step(w, dt);
  createWasmStepper()(saved.world, dt);
  expect(checksum(w)).toEqual(checksum(saved.world));
  expect(getVehicleSteeringState(saved.world, car(saved))).toEqual(getVehicleSteeringState(w, v));
  for (const enabled of [false, true]) {
    setVehicleEnabled(w, v, enabled);
    expect(isBodyEnabled(w, t.sleeve)).toBe(enabled);
    expect(isBodyEnabled(w, c.handwheel)).toBe(enabled);
    if (!enabled) expect(() => applyVehicleHandwheelLoad(w, v, { torque: 3 })).toThrow(/disabled/);
  }
  detachVehicleSuspension(w, v);
  expect(bodyCount(w)).toBe(2);
  removeJoint(saved.world, car(saved).rack!.column!.telescope!.joint);
  expect(() => setVehicleTelescopeLength(saved.world, car(saved), 0.12)).toThrow(/telescope/);
  expect(() => snapshotScenario(saved)).toThrow(/telescope/);
}, 30000);

it('rejects invalid lengths, stop tables and commands without partial loads', () => {
  for (const bad of [
    { length: 0.25, limits: [0.05, 0.3] },
    { length: 0.21 },
    { limits: [0.03, 0.03] },
    { stiffness: 0 },
    { damping: -1 },
    { sleeve: { mass: 0.4, inertia: [0.1, 0.1, 0] } },
    {
      stops: {
        rebound: {
          length: 0.21,
          curve: [
            [0, 0],
            [0.01, 10],
          ],
        },
      },
    },
  ]) {
    const doc = structuredClone(document);
    Object.assign(column(doc).telescope, bad);
    expect(() => loadScenario(JSON.stringify(doc), 'json')).toThrow();
  }
  const { w, v } = bench();
  const before = checksum(w);
  expect(() => setVehicleTelescopeLength(w, v, 0.21)).toThrow();
  expect(() => applyVehicleHandwheelLoad(w, v, { pull: 100, torque: NaN })).toThrow();
  expect(() => applyVehicleHandwheelLoad(w, v, { pull: Infinity })).toThrow();
  expect(checksum(w)).toEqual(before);
  const doc = structuredClone(document);
  Reflect.deleteProperty(column(doc), 'telescope');
  const fixed = loadScenario(JSON.stringify(doc), 'json'),
    old = car(fixed);
  expect(getVehicleSteeringState(fixed.world, old).column!.telescope).toBeUndefined();
  expect(() => setVehicleTelescopeLength(fixed.world, old, 0.12)).toThrow();
  applyVehicleHandwheelLoad(fixed.world, old, { torque: 3 });
  step(fixed.world, dt);
  expect(getVehicleSteeringState(fixed.world, old).column!.speed).toBeGreaterThan(0);
}, 30000);
