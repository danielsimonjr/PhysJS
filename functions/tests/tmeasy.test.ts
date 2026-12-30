import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import spec from '../../examples/vehicle-tmeasy.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyVehicle,
  createVehicle,
  createWasmStepper,
  createWorld,
  evaluateTire,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  getVehicleState,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setBodyEnabled,
  setPosition,
  setVehicleState,
  snapshotScenario,
  step,
  stepTMeasyTire,
  type LoadedScenario,
  type TMeasyModel,
  type VehicleOptions,
} from '../src/index';

const tire = spec.tire as unknown as TMeasyModel;
const options = spec as unknown as VehicleOptions;
const dt = 0.001,
  wasm = createWasmStepper();
function samples(set: string) {
  return readFileSync(new URL('./fixtures/chrono-tmeasy-' + set + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
}
const patch = {
  radius: 0.32,
  normalLoad: 4000,
  friction: 0.8,
  longitudinalSpeed: 10,
  lateralSpeed: 0,
  angularSpeed: 36,
};

it('reproduces 250 Chrono 10 TMeasy points and a 24-step tread history', () => {
  const rows = samples('points');
  expect(rows).toHaveLength(274);
  let z: readonly number[] = [0, 0];
  for (const [i, r] of rows.entries()) {
    if (i <= 250) z = [0, 0];
    const input = {
      radius: 0.32,
      longitudinalSpeed: r[0]!,
      lateralSpeed: r[1]!,
      angularSpeed: r[2]!,
      normalLoad: r[10]!,
      friction: r[4]!,
    };
    const out = stepTMeasyTire(tire, input, z, dt);
    if (i <= 250) expect(evaluateTire(tire, input).longitudinalForce).toBe(out.longitudinalForce);
    expect(Math.abs(out.effectiveRadius! - r[5]!)).toBeLessThan(1e-14);
    expect(Math.abs(out.slipRatio - r[6]!)).toBeLessThan(1e-12);
    expect(Math.abs(out.slipAngle - r[7]!)).toBeLessThan(1e-12);
    expect(Math.abs(out.longitudinalForce - r[8]!)).toBeLessThan(1e-8);
    expect(Math.abs(out.lateralForce - r[9]!)).toBeLessThan(1e-8);
    expect(Math.abs(out.rollingTorque - r[11]!)).toBeLessThan(1e-10);
    expect(Math.abs(out.aligningMoment - r[12]!)).toBeLessThan(1e-10);
    expect(Math.abs(out.next[0] - r[13]!)).toBeLessThan(1e-14);
    expect(Math.abs(out.next[1] - r[14]!)).toBeLessThan(1e-14);
    z = out.next;
  }
});

function car(speed: number) {
  const document = {
    version: 1,
    world: { dims: 3, gravity: [0, 0, 0] },
    assets: [
      {
        id: 'road',
        body: { type: 'static' },
        colliders: [
          { density: 1, shape: { type: 'box', halfExtents: [100, 1, 100] }, friction: 0.75 },
        ],
      },
      {
        id: 'body',
        body: {
          type: 'dynamic',
          mass: 1200,
          inertia: [800, 1500, 600],
          linearVelocity: [0, 0, speed],
        },
      },
    ],
    instances: [
      { id: 'road', asset: 'road', position: [0, -1, 0] },
      {
        id: 'car',
        asset: 'body',
        position: [0, 0.62, 0],
        axisLocks: { translation: [true, true, false], rotation: [true, true, true] },
      },
    ],
    controllers: [
      {
        id: 'controller',
        type: 'wheeled',
        chassis: 'car',
        options: {
          ...options,
          gears: [1],
          finalDrive: 4,
          maxBrakeTorque: 1600,
          frontBrake: 0.5,
          drivetrainInertia: 0,
          efficiency: 1,
          torqueCurve: [
            [800, 220],
            [5000, 220],
          ],
        },
      },
    ],
  };
  return loadScenario(JSON.stringify(document), 'json');
}

function controller(s: LoadedScenario) {
  const result = s.controllers.get('controller')!;
  if (result.type !== 'wheeled') throw Error('missing wheel controller');
  return result.vehicle;
}

it('converges to a straight-line traction, coast and braking run using native TMeasy forces', () => {
  const rows = samples('traction').filter((r) => r[0] === 128000);
  expect(rows).toHaveLength(6);
  let previous = new Array(5).fill(Infinity);
  for (const hz of [1000, 2000, 4000, 8000]) {
    const scene = car(9.6),
      w = scene.world,
      vehicle = controller(scene);
    let errors = new Array<number>(5).fill(0);
    for (let i = 0; i < (3 * hz) / 50; i++) {
      const input = {
        throttle: i < hz / 50 ? 1 : 0,
        gear: i < hz / 50 ? 1 : 0,
        brake: i >= (2 * hz) / 50 ? 1 : 0,
        steering: 0,
      };
      const { wheels } = applyVehicle(w, vehicle, input, 1 / hz);
      step(w, 1 / hz);
      if ((i + 1) % (hz / 100)) continue;
      const row = rows.find((r) => r[1] === ((i + 1) * 1000) / hz)!;
      const wheel = wheels[0]!;
      expect(wheel.contact!.normalLoad).toBeCloseTo(3000, 8);
      expect(wheel.tire!.effectiveRadius).toBeCloseTo(0.315, 10);
      const actual = [
        getPosition(w, vehicle.chassis)[2]!,
        getLinearVelocity(w, vehicle.chassis)[2]!,
        wheel.angularSpeed!,
        wheel.angle!,
        wheel.tire!.longitudinalForce,
      ];
      errors = errors.map((v, k) => Math.max(v, Math.abs(actual[k]! - row[k + 2]!)));
    }
    errors.forEach((e, i) => expect(e).toBeLessThan(0.55 * previous[i]));
    previous = errors;
  }
  [3.1e-6, 1.2e-5, 0.00095, 9e-6, 1.57].forEach((limit, i) =>
    expect(previous[i]).toBeLessThan(limit)
  );
}, 30000);

it('advances the tread once per wheel, writes checkpoint history and clears airborne tread strain', () => {
  const scene = car(0.05);
  const source = serializeScenario(scene.scenario, 'yaml');
  const fromYaml = loadScenario(source, 'yaml');
  const vehicle = controller(scene);
  const coast = { gear: 0, throttle: 0, brake: 0, steering: 0 };
  const drive = { ...coast, gear: 1, throttle: 0.5, steering: 0.3 };
  const a = applyVehicle(scene.world, vehicle, drive, dt);
  applyVehicle(fromYaml.world, controller(fromYaml), drive, dt);
  step(scene.world, dt);
  wasm(fromYaml.world, dt);
  const saved = getVehicleState(vehicle);
  expect(Math.abs(saved.bristles![0]!)).toBeGreaterThan(0);
  expect(getVehicleState(controller(fromYaml))).toEqual(saved);
  const wheel = a.wheels[0]!,
    force = wheel.tire!;
  const expected = stepTMeasyTire(
    tire,
    {
      radius: 0.32,
      normalLoad: wheel.contact!.normalLoad,
      friction: 0.75,
      longitudinalSpeed: 0.05 * Math.cos(wheel.steering) + (dt * force.longitudinalForce) / 300,
      lateralSpeed: -0.05 * Math.sin(wheel.steering) + (dt * force.lateralForce) / 300,
      angularSpeed: wheel.angularSpeed!,
    },
    [0, 0],
    dt
  );
  expect(saved.bristles![0]).toBeCloseTo(expected.next[0], 13);
  expect(saved.bristles![1]).toBeCloseTo(expected.next[1], 13);
  expect(() => setVehicleState(vehicle, { ...saved, bristles: [NaN] })).toThrow();
  expect(getVehicleState(vehicle)).toEqual(saved);
  const copy = restoreScenario(snapshotScenario(scene));
  const restored = controller(copy);
  for (let i = 0; i < 12; i++) {
    const input = i < 6 ? drive : coast;
    expect(applyVehicle(scene.world, vehicle, input, dt)).toEqual(
      applyVehicle(copy.world, restored, input, dt)
    );
    step(scene.world, dt);
    wasm(copy.world, dt);
  }
  expect(snapshotScenario(scene)).toEqual(snapshotScenario(copy));
  setBodyEnabled(scene.world, vehicle.chassis, false);
  const prior = getVehicleState(vehicle);
  expect(() => applyVehicle(scene.world, vehicle, drive, dt)).toThrow(/disabled/);
  expect(getVehicleState(vehicle)).toEqual(prior);
  setBodyEnabled(scene.world, vehicle.chassis, true);
  setPosition(scene.world, vehicle.chassis, [0, 4, 0]);
  applyVehicle(scene.world, vehicle, coast, dt);
  expect(getVehicleState(vehicle).bristles).toEqual(new Array(8).fill(0));
}, 15000);

it('conserves linear momentum on a dynamic conveyor and reacts to steering and shaft torque', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const ground = addBody(w, {
    type: 'dynamic',
    position: [0, -1, 0],
    mass: 6000,
    inertia: [5000, 5000, 5000],
  });
  addCollider(w, ground, {
    density: 1,
    contributesMass: false,
    shape: { type: 'box', halfExtents: [100, 1, 100] },
    friction: 0.5,
    surfaceVelocity: [0, 0, 1],
  });
  const chassis = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    position: [0, 0.62, 0],
    linearVelocity: [0, 0, 12],
  });
  const v = createVehicle(w, chassis, options);
  const input = { gear: 0, steering: 0.25, throttle: 0, brake: 0 };
  const { wheels } = applyVehicle(w, v, input, dt);
  expect(wheels[0]!.tire!.lateralForce).toBeGreaterThan(0);
  const rear = wheels[2]!;
  const t = rear.tire!;
  expect(t.longitudinalForce).toBeGreaterThan(0);
  const response = 4 * dt * (1 / 1200 + 1 / 6000);
  const expected = evaluateTire(tire, {
    ...patch,
    friction: 0.5,
    normalLoad: rear.contact!.normalLoad,
    longitudinalSpeed: 11 + response * t.longitudinalForce,
    angularSpeed: rear.angularSpeed!,
  });
  expect(t.longitudinalForce).toBeCloseTo(expected.longitudinalForce, 5);
  expect((options.wheelInertia! * (rear.angularSpeed! - 12 / 0.32)) / dt).toBeCloseTo(
    rear.rollingTorque! - t.effectiveRadius! * t.longitudinalForce,
    7
  );
  step(w, dt);
  const a = getLinearVelocity(w, chassis),
    b = getLinearVelocity(w, ground);
  expect(getAngularVelocity(w, chassis)[1]).not.toBe(0);
  for (let i = 0; i < 3; i++)
    expect(1200 * a[i]! + 6000 * b[i]!).toBeCloseTo(i === 2 ? 14400 : 0, 9);
});

it('checks the interpolated curve and slip transition, zero-grip tread, and parameter detachment', () => {
  const input = { ...patch, longitudinalSpeed: 0, angularSpeed: 0 };
  const resting = stepTMeasyTire(tire, input, [0.001, -0.002], dt);
  expect(resting.longitudinalForce).toBeCloseTo(-100, 10);
  expect(resting.lateralForce).toBeCloseTo(200, 10);
  for (const override of [{ normalLoad: 0 }, { friction: 0 }]) {
    const out = stepTMeasyTire(tire, { ...input, ...override }, resting.next, dt);
    expect(out.next).toEqual([0, 0]);
    expect(Math.hypot(out.lateralForce, out.longitudinalForce)).toBe(0);
  }
  const s = car(0);
  const local = structuredClone(options);
  const v = createVehicle(s.world, controller(s).chassis, local);
  const old = (v.options.tire as TMeasyModel).longitudinal.peakForce;
  const authored = (local.tire as TMeasyModel).longitudinal.peakForce;
  expect(old).not.toBe(authored);
  expect(Object.isFrozen(old)).toBe(true);
  for (const bad of [
    { maxLoad: 3000 },
    { bristleDamping: -0.01 },
    { slipSpeed: 0 },
    { referenceFriction: 0 },
    { radialStiffness: 0 },
    { trail: { ...tire.trail, zeroSlip: [0.3, 0.9] } },
    { longitudinal: { ...tire.longitudinal, slidingSlip: [0.11, 0.15] } },
    { longitudinal: { ...tire.longitudinal, peakSlip: [0.02, 0.1] } },
  ]) {
    expect(() => evaluateTire({ ...tire, ...bad } as TMeasyModel, input)).toThrow();
  }
  expect(() => stepTMeasyTire(tire, input, [0, NaN], dt)).toThrow();
  expect(() => stepTMeasyTire(tire, input, [0, 0], 0)).toThrow();
});

it('maintains the calibrated peak, short transition and sliding plateau', () => {
  // A short interval from peak to full sliding selects the cubic branch.
  const model: TMeasyModel = {
    ...tire,
    referenceFriction: 1,
    longitudinal: { ...tire.longitudinal, slidingSlip: [0.16, 0.18] },
  };
  function at(s: number) {
    const circumferential = 15;
    return evaluateTire(model, {
      ...patch,
      friction: 1,
      angularSpeed: circumferential / (0.32 - 0.02 / 3),
      longitudinalSpeed: circumferential - s * (circumferential + 0.01),
    }).longitudinalForce;
  }
  expect(at(0.12)).toBeCloseTo(4000, 8);
  expect(at(0.14)).toBeCloseTo(3500, 8);
  expect(at(0.16)).toBeCloseTo(3000, 8);
  expect(at(0.5)).toBeCloseTo(3000, 8);
  expect(at(-0.14)).toBeCloseTo(-3500, 8);
});

it('resolves TMeasy traction in a banked surface frame', () => {
  const theta = 0.3,
    s = Math.sin(theta),
    c = Math.cos(theta),
    rotation = [Math.cos(theta / 2), 0, 0, Math.sin(theta / 2)];
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const road = addBody(w, { type: 'static', position: [s, -c, 0], rotation });
  addCollider(w, road, {
    density: 1,
    shape: { type: 'box', halfExtents: [100, 1, 100] },
    friction: 0.8,
  });
  const car = addBody(w, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    position: [-0.62 * s, 0.62 * c, 0],
    rotation,
    linearVelocity: [0, 0, 10],
  });
  const vehicle = createVehicle(w, car, options);
  const { wheels } = applyVehicle(
    w,
    vehicle,
    { gear: 1, throttle: 1, steering: 0.25, brake: 0 },
    dt
  );
  for (const wheel of wheels) {
    const { force, normalLoad } = wheel.contact!;
    expect(normalLoad).toBeCloseTo(3000, 8);
    expect(-s * force[0]! + c * force[1]!).toBeCloseTo(normalLoad, 8);
    expect(Math.hypot(c * force[0]! + s * force[1]!, force[2]!)).toBeCloseTo(
      Math.hypot(wheel.tire!.longitudinalForce, wheel.tire!.lateralForce),
      8
    );
  }
});
