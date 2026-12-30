import { expect, it } from 'bun:test';
import document from '../../examples/vehicle-column.json' with { type: 'json' };
import {
  addBody,
  applyForce,
  applyVehicle,
  bodyCount,
  checksum,
  createVehicle,
  createWorld,
  detachVehicleSuspension,
  getJoint,
  getVehicleState,
  getVehicleSteeringState,
  isBodyEnabled,
  loadScenario,
  removeJoint,
  restoreScenario,
  serializeScenario,
  setAxisLocks,
  setBodyEnabled,
  setJointAxisMotor,
  setJointServo,
  setLinearVelocity,
  setVehicleEnabled,
  setVehicleSteering,
  snapshotScenario,
  step,
  type VehicleOptions,
  type VehicleColumnOptions,
  type LoadedScenario,
} from '../src/index';

const options = document.controllers[0]!.options as unknown as VehicleOptions;
const suspension = options.suspension!;
const steering = suspension.steering!;
const column = steering.column!;
const dt = 0.001;
const input = { throttle: 0.75, gear: 1, steering: 0.3, brake: 0 };
const vehicle = (loaded: LoadedScenario) => {
  const c = loaded.controllers.get('controller');
  if (c?.type !== 'wheeled') throw Error('missing controller');
  return c.vehicle;
};
const car = { type: 'dynamic', mass: 1200, inertia: [800, 1500, 600] } as const;
function bench(changes: Partial<VehicleColumnOptions> = {}, assisted = true) {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 64 } });
  const chassis = addBody(w, car);
  setAxisLocks(w, chassis, { translation: [true, true, true], rotation: true });
  const { assist: _, ...manual } = column;
  const v = createVehicle(w, chassis, {
    ...options,
    restLength: 0.302,
    suspension: {
      ...suspension,
      steering: { ...steering, column: { ...(assisted ? column : manual), ...changes } },
    },
  });
  return { w, v, c: v.rack!.column! };
}

it('balances driver torque, bar work and both inertias before the rack teeth engage', () => {
  const { w, v } = bench({ backlash: 0.002 });
  setVehicleSteering(w, v, 1);
  step(w, dt);
  const r = getVehicleSteeringState(w, v),
    c = r.column!;
  expect(c.target).toBeGreaterThan(Math.PI);
  expect(c.driverTorque).toBeCloseTo(12, 10);
  expect(c.assistTorque).toBe(0);
  expect(c.barTorque).toBeCloseTo(100 * c.twist + 0.6 * c.twistSpeed, 10);
  expect(c.driverTorque - c.barTorque).toBeCloseTo((0.04 * c.speed) / dt, 10);
  expect(c.barTorque).toBeCloseTo((0.008 * r.pinionSpeed) / dt, 10);
  expect(r.force).toBe(0);
  expect(r.position).toBeCloseTo(0, 12);
  expect(c.meshError).toBeGreaterThan(0);
  const kinetic = 0.5 * (0.04 * c.speed ** 2 + 0.008 * r.pinionSpeed ** 2);
  // Backward Euler dissipates one extra quadratic increment from rest.
  expect(c.driverTorque * c.angle).toBeCloseTo(2 * (kinetic + c.energy) + dt * c.dampingPower, 11);
  for (let i = 0; i < 50; i++) {
    setVehicleSteering(w, v, 1);
    step(w, dt);
  }
  const loaded = getVehicleSteeringState(w, v);
  expect(loaded.column!.meshError).toBeCloseTo(0.002, 6);
  expect(loaded.force).toBeLessThan(-1);
  expect(loaded.position).toBeLessThan(-0.0001);
  expect(loaded.pinionTorque * loaded.pinionSpeed).toBeCloseTo(loaded.speed * loaded.force, 3);
}, 60000);

it('preserves signed pinion phase and torsion past half a turn', () => {
  const { w, v } = bench();
  for (let j = 0; j < 350; j++) {
    setVehicleSteering(w, v, -1);
    step(w, dt);
  }
  const s = getVehicleSteeringState(w, v),
    c = s.column!;
  expect(s.pinionAngle).toBeLessThan(-Math.PI);
  expect(c.angle).toBeLessThan(-Math.PI);
  expect(c.twist).toBeCloseTo(c.angle - s.pinionAngle, 8);
  expect(Math.abs(c.meshError)).toBeLessThan(2e-6);
  expect(s.position).toBeGreaterThan(0.063);
  expect(s.position).toBeLessThan(Math.abs(s.travel) + 0.00001);
}, 60000);

it('samples power assistance from elastic twist with speed fade, saturation and release', () => {
  const { w, v, c } = bench();
  setVehicleSteering(w, v, 0.5);
  step(w, dt);
  const r = getVehicleSteeringState(w, v);
  const theoretical = 2 * 100 * r.column!.twist;
  expect(theoretical).toBeGreaterThan(0);
  setVehicleSteering(w, v, 0.5);
  expect(getJoint(w, c.pinionJoint)!.motor!.maxEffort).toBeCloseTo(theoretical, 10);
  setAxisLocks(w, v.chassis, {});
  for (const speed of [15, -15]) {
    setLinearVelocity(w, v.chassis, [0, 0, speed]);
    setVehicleSteering(w, v, 0.5);
    expect(getJoint(w, c.pinionJoint)!.motor!.maxEffort).toBeCloseTo(theoretical / 2, 10);
  }
  setAxisLocks(w, v.chassis, { translation: [true, true, true], rotation: true });
  for (let j = 1; j <= 28; j++) {
    setVehicleSteering(w, v, 0.5);
    step(w, dt);
  }
  const full = getVehicleSteeringState(w, v);
  expect(full.column!.assistTorque).toBeCloseTo(10, 6);
  expect(full.column!.driverTorque).toBeCloseTo(12, 6);
  expect(full.column!.meshError).toBeCloseTo(0, 6);
  setJointServo(w, c.driverJoint, 0, 28, 1.1, 0);
  for (let j = 0; j < 60; j++) {
    const sample = getVehicleSteeringState(w, v).column!.twist;
    setVehicleSteering(w, v, 0);
    step(w, dt);
    const measured = getVehicleSteeringState(w, v).column!.assistTorque;
    expect(measured).toBeCloseTo(Math.min(10, Math.max(-10, 200 * sample)), 6);
  }
  const loose = getVehicleSteeringState(w, v);
  expect(loose.column!.driverTorque).toBe(0);
  expect(Math.abs(loose.column!.assistTorque)).toBeLessThan(1);
}, 60000);

it('transmits a road load back through a passive column to the free handwheel', () => {
  const { w, v, c } = bench({}, false);
  setJointServo(w, c.driverJoint, 0, 28, 1.1, 0);
  for (let i = 0; i < 10; i++) {
    applyForce(w, v.rack!.body, [-850, 0, 0]);
    step(w, dt);
  }
  const s = getVehicleSteeringState(w, v);
  expect(s.column!.assistTorque).toBe(0);
  expect(s.column!.driverTorque).toBe(0);
  expect(s.column!.speed).toBeGreaterThan(0);
  expect(s.pinionSpeed).toBeGreaterThan(s.column!.speed);
  expect(s.pinionTorque).toBeLessThan(0);
  expect(s.column!.twist).toBeLessThan(0);
  expect(s.column!.barTorque).toBeLessThan(0);
});

it('samples entering TMeasy slip explicitly and keeps the default implicit response', () => {
  const model = (mode?: 'explicit' | 'implicit') => {
    const doc = structuredClone(document);
    const o = doc.controllers[0]!.options;
    if (mode) o.tireIntegration = mode;
    else Reflect.deleteProperty(o, 'tireIntegration');
    const load = loadScenario(JSON.stringify(doc), 'json');
    const result = applyVehicle(load.world, vehicle(load), input, dt);
    return result.wheels[0]!;
  };
  const sampled = model('explicit'),
    implicit = model('implicit');
  expect(model()).toEqual(implicit);
  expect(sampled.tire!.longitudinalForce).toBeCloseTo(-1082.3797188176295, 8);
  expect(sampled.angularSpeed).toBeCloseTo(35.407757289854985, 9);
  expect(implicit.tire!.longitudinalForce).toBeGreaterThan(sampled.tire!.longitudinalForce + 490);
});

it('restores an assisted column and every driven wheel from a JSON or YAML scenario checkpoint', () => {
  const a = loadScenario(JSON.stringify(document), 'json');
  const b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  const advance = (s: LoadedScenario) => {
    const result = applyVehicle(s.world, vehicle(s), input, dt);
    step(s.world, dt);
    return result;
  };
  expect(advance(a)).toEqual(advance(b));
  expect(advance(a)).toEqual(advance(b));
  const v = vehicle(a);
  expect(getVehicleSteeringState(a.world, v).column!.assistTorque).toBeGreaterThan(0);
  const replay = restoreScenario(snapshotScenario(a));
  expect(advance(a)).toEqual(advance(replay));
  expect(getVehicleSteeringState(a.world, v)).toEqual(
    getVehicleSteeringState(replay.world, vehicle(replay))
  );
  expect(checksum(a.world)).toEqual(checksum(replay.world));
  const w = a.world,
    c = v.rack!.column!;
  setVehicleEnabled(w, v, false);
  expect([c.handwheel, c.pinion].every((b) => !isBodyEnabled(w, b))).toBe(true);
  setVehicleEnabled(w, v, true);
  detachVehicleSuspension(w, v);
  expect(bodyCount(w)).toBe(2);
  expect(w.joints.byHandle.size).toBe(0);
}, 60000);

it('rejects a disabled or broken column before any wheel or servo changes', () => {
  const load = loadScenario(JSON.stringify(document), 'json'),
    w = load.world;
  const v = vehicle(load),
    c = v.rack!.column!;
  for (const bad of [
    () => setBodyEnabled(w, c.handwheel, false),
    () => {
      setBodyEnabled(w, c.handwheel, true);
      setJointAxisMotor(w, c.torsionJoint, 'AngX', {
        target: 0,
        stiffness: column.stiffness,
        damping: column.damping,
        maxEffort: 0,
      });
    },
    () => removeJoint(w, c.torsionJoint),
  ]) {
    bad();
    const before = checksum(w),
      state = getVehicleState(v);
    expect(() => applyVehicle(w, v, input, dt)).toThrow(/column/);
    expect(checksum(w)).toBe(before);
    expect(getVehicleState(v)).toEqual(state);
  }
  expect(() => snapshotScenario(load)).toThrow(/column/);
});

it('validates column travel, inertias, stiffness and controls before committing the assembly', () => {
  const w = createWorld({ dims: 3 }),
    chassis = addBody(w, car),
    before = checksum(w);
  for (const bad of [
    { offset: 0.39 },
    { length: 0 },
    { backlash: -0.1 },
    { backlash: 0.1 },
    { stiffness: 0 },
    { damping: NaN },
    { pinion: { mass: -1, inertia: [1, 1, 1] } },
    { handwheel: { mass: 1, inertia: [1, 0, 1] } },
    { assist: { ...column.assist!, speed: 0 } },
    { assist: { ...column.assist!, fadeSpeed: 0 } },
    { unknown: true },
  ]) {
    expect(() =>
      createVehicle(w, chassis, {
        ...options,
        suspension: { ...suspension, steering: { ...steering, column: { ...column, ...bad } } },
      })
    ).toThrow();
    expect(checksum(w)).toBe(before);
  }
  expect(() =>
    createVehicle(w, chassis, { ...options, tireIntegration: 'other' } as unknown as VehicleOptions)
  ).toThrow(/integration/);
});
