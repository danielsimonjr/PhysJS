import { it, expect } from 'bun:test';
import options from '../../examples/vehicle.json' with { type: 'json' };
import { createWorld } from '../src/world/create-world';
import {
  addBody,
  getLinearVelocity,
  getAngularVelocity,
  setBodyEnabled,
  setLinearVelocity,
} from '../src/world/bodies';
import { addCollider } from '../src/world/colliders';
import { applyRayWheel, previewRayWheel } from '../src/dynamics/controller';
import { applyForce } from '../src/dynamics/loads';
import { checksum } from '../src/world/snapshot';
import { step } from '../src/world/step';
import {
  createVehicle,
  applyVehicle,
  getVehicleState,
  setVehicleState,
  type VehicleInput,
} from '../src/vehicle';
const dt = 1 / 120;
const drive = { throttle: 1, gear: 1, steering: 0, brake: 0 };
function setup(height = 0.62) {
  const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
  const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
  addCollider(world, ground, { density: 1, shape: { type: 'box', halfExtents: [100, 1, 100] } });
  const body = addBody(world, {
    type: 'dynamic',
    position: [0, height, 0],
    mass: 1200,
    inertia: [800, 1500, 600],
  });
  const vehicle = createVehicle(world, body, options);
  function tick(input: VehicleInput) {
    const result = applyVehicle(world, vehicle, input, dt);
    step(world, dt);
    return result;
  }
  return { world, body, vehicle, tick };
}
it('balances weight at equilibrium and accelerates according to shaft torque and axle ratio', () => {
  const { world, body, tick } = setup();
  const { wheels, ratio, rpm } = tick(drive);
  expect(rpm).toBe(800);
  expect(ratio).toBeCloseTo(11.2);
  const torque = 150 * 11.2 * 0.9;
  for (const wheel of wheels) {
    expect(wheel.driveTorque).toBeCloseTo(torque / 4, 9);
    expect(wheel.contact!.normalLoad).toBeCloseTo(3000, 9);
  }
  expect(getLinearVelocity(world, body)[1]).toBeCloseTo(0, 10);
  expect(getLinearVelocity(world, body)[2]).toBeCloseTo((dt * torque) / 0.32 / 1200, 10);
});
it('uses Ackermann steering to yaw and service brakes to slow down', () => {
  const { world, body, tick } = setup();
  for (let i = 0; i < 60; i++) tick(drive);
  const v = getLinearVelocity(world, body)[2]!;
  expect(v).toBeGreaterThan(1.5);
  const { wheels } = tick({ ...drive, steering: 0.6 });
  expect(wheels[1]!.steering).toBeGreaterThan(wheels[0]!.steering);
  expect(wheels[2]!.steering).toBe(0);
  expect(getAngularVelocity(world, body)[1]).toBeGreaterThan(0);
  for (let i = 0; i < 20; i++) tick({ ...drive, gear: 0, brake: 1, throttle: 0 });
  expect(getLinearVelocity(world, body)[2]).toBeLessThan(v * 0.5);
});
it('interpolates engine torque, splits drive between axles and cuts power above the curve', () => {
  const { world, body } = setup();
  const vehicle = createVehicle(world, body, { ...options, frontDrive: 0 });
  setLinearVelocity(world, body, [0, 0, (1900 * Math.PI * 0.32) / (30 * 11.2)]);
  const result = applyVehicle(world, vehicle, drive, dt);
  expect(result.engineTorque).toBeCloseTo(200, 9);
  expect(result.wheels[0]!.driveTorque).toBe(0);
  expect(result.wheels[2]!.driveTorque).toBeCloseTo(100 * 11.2 * 0.9, 9);
  setLinearVelocity(world, body, [0, 0, 100]);
  expect(applyVehicle(world, vehicle, drive, dt).engineTorque).toBe(0);
});
it('respects reverse, neutral and loss of ground contact', () => {
  const { world, body, tick } = setup();
  tick({ ...drive, gear: 0 });
  expect(getLinearVelocity(world, body)[2]).toBe(0);
  tick({ ...drive, gear: -1 });
  expect(getLinearVelocity(world, body)[2]).toBeLessThan(0);
  const air = setup(5);
  expect(air.tick(drive).wheels.every((w) => !w.contact)).toBe(true);
  expect(getLinearVelocity(air.world, air.body)[2]).toBe(0);
});
it('rejects malformed inputs before applying wheel forces', () => {
  const { world, body, tick } = setup();
  expect(() =>
    createVehicle(world, body, {
      ...options,
      torqueCurve: [
        [10, 1],
        [10, 2],
      ],
    })
  ).toThrow();
  expect(() => createVehicle(world, body, { ...options, gears: [1, 0] })).toThrow();
  expect(() => tick({ ...drive, steering: 1.1 })).toThrow();
  expect(() => tick({ ...drive, gear: 6 })).toThrow();
  expect(() => tick({ ...drive, throttle: NaN })).toThrow();
  step(world, dt);
  expect(getLinearVelocity(world, body)[1]).toBeCloseTo(-10 * dt, 10);
});

it('previews a wheel without waking or applying loads, then applies the same force once', () => {
  const { world, body } = setup();
  const wheel = {
    anchor: [0, 0, 0],
    forward: [0, 0, 1],
    direction: [0, -1, 0],
    radius: 0.32,
    restLength: 0.4,
    stiffness: 30000,
    damping: 3000,
    cornering: 6000,
    friction: 1,
    drive: 500,
  };
  setBodyEnabled(world, body, false);
  const before = checksum(world);
  const contact = previewRayWheel(world, body, wheel);
  expect(contact!.normalLoad).toBeCloseTo(3000, 8);
  expect(() => applyRayWheel(world, body, wheel)).toThrow('disabled vehicle chassis');
  expect(checksum(world)).toBe(before);
  setBodyEnabled(world, body, true);
  expect(applyRayWheel(world, body, wheel)).toEqual(contact);
  step(world, dt);
  expect(getLinearVelocity(world, body)[2]).toBeCloseTo((500 * dt) / 1200, 10);
});

function onDynamicRoad(enabled = true) {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const road = addBody(world, { type: 'dynamic', mass: 8000, position: [0, -1, 0] });
  addCollider(world, road, {
    shape: { type: 'box', halfExtents: [10, 1, 10] },
    density: 1,
    contributesMass: false,
  });
  const body = addBody(world, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    position: [0, 0.62, 0],
    enabled,
  });
  return { world, body, road };
}

it('leaves a paused vehicle, its wheel state and the dynamic road unchanged', () => {
  const { world, body, road } = onDynamicRoad(false);
  const basic = createVehicle(world, body, options);
  const vehicle = createVehicle(world, body, {
    ...options,
    wheelInertia: 1.2,
    tire: { model: 'fiala', longitudinalStiffness: 80000, lateralStiffness: 60000 },
  });
  const state = { wheelSpeeds: [3, 3, 3, 3], wheelAngles: [1, 1, 1, 1] };
  setVehicleState(vehicle, state);
  const before = checksum(world);
  for (const car of [basic, vehicle]) {
    expect(() => applyVehicle(world, car, drive, dt)).toThrow('disabled vehicle chassis');
    expect(checksum(world)).toBe(before);
  }
  expect(getVehicleState(vehicle)).toEqual(state);
  setBodyEnabled(world, body, true);
  applyVehicle(world, vehicle, drive, dt);
  step(world, dt);
  expect(getLinearVelocity(world, road)[1]).toBeLessThan(0);
  expect(getVehicleState(vehicle)).not.toEqual(state);
});

it('does not partly apply either rolling model when a dynamic road reaction overflows', () => {
  for (const inertial of [false, true]) {
    const { world, body, road } = onDynamicRoad();
    const vehicle = createVehicle(world, body, {
      ...options,
      friction: 0,
      stiffness: 1e300,
      ...(inertial
        ? {
            wheelInertia: 1.2,
            tire: {
              model: 'fiala' as const,
              longitudinalStiffness: 80000,
              lateralStiffness: 60000,
            },
          }
        : {}),
    });
    applyForce(world, road, [0, -Number.MAX_VALUE, 0]);
    const before = checksum(world),
      state = structuredClone(vehicle);
    expect(() => applyVehicle(world, vehicle, drive, dt)).toThrow('body load overflow');
    expect(checksum(world)).toBe(before);
    expect(vehicle).toEqual(state);
  }
});
