import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import example from '../../examples/vehicle-shafts.json' with { type: 'json' };
import mixed from '../../examples/vehicle-mixed.json' with { type: 'json' };
import {
  addBody,
  applyVehicle,
  createVehicle,
  createWorld,
  createWasmStepper,
  getVehicleState,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  setLinearVelocity,
  setPosition,
  getVehicleSteeringState,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setVehicleState,
  snapshotScenario,
  step,
  type LoadedScenario,
  type VehicleOptions,
  type VehicleTelemetry,
} from '../src/index';

const dt = 0.001,
  wasm = createWasmStepper();
const base = example.controllers[0]!.options as unknown as VehicleOptions;
const settings = base.shaftDrive!;
const automatic = { gear: 'auto' as const, throttle: 1, brake: 0, steering: 0 };
const native = new Map(
  readFileSync(new URL('./fixtures/chrono-vehicle-shafts.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => {
      const r = row.split(',').map(Number);
      return [r[0]!, r];
    })
);
function car(s: LoadedScenario, id = 'road') {
  const c = s.controllers.get(id);
  if (c?.type !== 'wheeled') throw new Error('missing wheeled controller');
  return c.vehicle;
}
const phases = ['neutral', 'engaged', 'releasing', 'selecting', 'synchronizing', 'engaging'];

function sample(s: LoadedScenario, n: number, advance = step) {
  const vehicle = car(s),
    world = s.world;
  const t = applyVehicle(
    world,
    vehicle,
    { ...automatic, throttle: n <= 610 ? 1 : 0, clutch: n > 580 ? 1 : 0, brake: n > 940 ? 0.2 : 0 },
    dt
  );
  advance(world, dt);
  const row = native.get(n);
  if (row) {
    const d = t.shaftDrive!,
      box = d.gearbox;
    const values = [
      n,
      box.gear,
      phases.indexOf(box.phase),
      getPosition(world, vehicle.chassis)[2]!,
      getLinearVelocity(world, vehicle.chassis)[2]!,
      t.wheels.reduce((sum, w) => sum + w.contact!.force[2]!, 0),
      d.engine.relativeSpeed,
      ...box.speeds.slice(0, 2),
      box.torques[0]!,
      d.rear!.torques[1]!,
      d.housingTorque,
      ...t.wheels.map((w) => w.angularSpeed!),
      ...d.roadTorques,
    ];
    expect(values).toHaveLength(row.length);
    values.forEach((x, i) => expect(x).toBeCloseTo(row[i]!, 6));
  }
  return t;
}

it('matches the rolling Chrono car through release, open selection and synchronization on split friction', () => {
  const s = loadScenario(JSON.stringify(example), 'json');
  expect(car(s).shaftDrive!.inertias).toEqual([0.28, 0.16, 0.888]);
  const a = loadScenario(serializeScenario(s.scenario, 'yaml'), 'yaml');
  const t = sample(a, 1);
  expect(t.wheels[2]!.driveTorque).toBe(t.wheels[3]!.driveTorque);
  expect(t.wheels[2]!.angularSpeed).not.toBe(t.wheels[3]!.angularSpeed);
  expect(t.rpm).toBeCloseTo((t.shaftDrive!.engine.relativeSpeed * 30) / Math.PI, 10);
  for (let i = 2; i <= 160; i++) sample(a, i);
  const b = restoreScenario(snapshotScenario(a));
  for (let i = 161; i <= 190; i++) expect(sample(b, i, wasm)).toEqual(sample(a, i));
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
}, 30000);

it('transmits engine braking and service brake impulses at the locked converter', () => {
  // Seed the independent native frame 936. In high-speed straight running
  // the tire response is independent of the low-speed bristles.
  const s = loadScenario(JSON.stringify(example), 'json');
  const v = car(s),
    from = native.get(936)!,
    state = getVehicleState(v);
  setPosition(s.world, v.chassis, [0, 0.62, from[3]!]);
  setLinearVelocity(s.world, v.chassis, [0, 0, from[4]!]);
  setVehicleState(v, {
    ...state,
    wheelSpeeds: from.slice(12, 16),
    shaftDrive: {
      ...state.shaftDrive!,
      time: 0.936,
      running: true,
      speeds: from.slice(6, 9),
      gearbox: [2, 2, 1, 0.32, 280, 1, 0],
    },
  });
  for (let i = 937; i <= 952; i++) {
    const t = sample(s, i);
    expect(t.engineTorque).toBeLessThan(0);
    expect(t.shaftDrive!.lockup!.status).toBe('locked');
    if (i <= 940) expect(t.wheels[2]!.driveTorque).toBeLessThan(0);
    else expect(t.wheels[2]!.brakeTorque).toBeCloseTo(-144, 10);
  }
});

function airborne(o: VehicleOptions = base) {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const chassis = addBody(world, { type: 'dynamic', mass: 1000, inertia: [500, 500, 500] });
  return { world, chassis, vehicle: createVehicle(world, chassis, o) };
}

function checkBalance(t: VehicleTelemetry, before: readonly number[]) {
  for (const [i, w] of t.wheels.entries()) {
    const net = t.shaftDrive!.roadTorques[i]! + w.driveTorque + w.brakeTorque!;
    expect(1.2 * (w.angularSpeed! - before[i]!)).toBeCloseTo(dt * net, 10);
  }
}

it('balances an AWD center, both limited-slip packs and the free chassis about the transverse axis', () => {
  const {
    world,
    chassis,
    vehicle: v,
  } = airborne({
    ...base,
    frontDrive: 0.35,
    shaftDrive: { ...settings, limitedSlipTorque: 18, axleInertia: 0.5 },
  });
  setVehicleState(v, { ...getVehicleState(v), wheelSpeeds: [8, -8, -6, 6] });
  for (let i = 0; i < 5; i++) {
    const before = getVehicleState(v).wheelSpeeds;
    const t = applyVehicle(world, v, { ...automatic, gear: 1, clutch: 0.4 }, dt);
    checkBalance(t, before);
    const d = t.shaftDrive!,
      center = d.center!;
    expect(center.speed).toBeCloseTo(0, 10);
    expect(d.front!.speed).toBeCloseTo(0, 10);
    expect(d.rear!.speed).toBeCloseTo(0, 10);
    expect(center.torques[1]!).toBeCloseTo(-0.35 * center.torques[0]!, 9);
    expect(d.frontClutch!.torques[0]!).toBeCloseTo(-18, 9);
    expect(d.rearClutch!.torques[0]!).toBeCloseTo(18, 9);
    step(world, dt);
    const end = getVehicleState(v);
    const shafts = end.shaftDrive!.speeds.reduce(
      (sum, s, j) => sum + v.shaftDrive!.inertias[j]! * s,
      0
    );
    const hubs = end.wheelSpeeds.reduce((sum, s) => sum + 1.2 * s, 0);
    expect(500 * getAngularVelocity(world, chassis)[0]! + shafts + hubs).toBeCloseTo(
      0.28 * 220,
      10
    );
  }
});

it('launches in reverse through the front differential, holds the brakes and releases in neutral', () => {
  const { world, vehicle: v } = airborne({
    ...base,
    frontDrive: 1,
    shaftDrive: { ...settings, gearbox: { ...settings.gearbox, selector: -1 } },
  });
  const reverse = { ...automatic, gear: -1 };
  const held = applyVehicle(world, v, { ...reverse, brake: 1 }, dt);
  for (const w of held.wheels) expect(w.angularSpeed!).toBeCloseTo(0, 10);
  expect(held.wheels[0]!.driveTorque).toBeLessThan(0);
  expect(held.wheels[2]!.driveTorque).toBe(0);
  const free = applyVehicle(world, v, reverse, dt);
  expect(free.wheels[1]!.angularSpeed!).toBeLessThan(0);
  const neutral = applyVehicle(world, v, { ...automatic, gear: 0 }, dt);
  expect(neutral.ratio).toBe(0);
  expect(neutral.shaftDrive!.gearbox.torques[1]).toBe(0);
});

it('restores the engine latch and manifold with JSON-safe wheel and shift history', () => {
  const opts = {
    ...base,
    shaftDrive: {
      ...settings,
      initialSpeed: 0,
      governor: {
        starterTorque: 180,
        starterSpeed: 50,
        fireSpeed: 2,
        stallSpeed: 1,
        idleSpeed: 60,
        idleGain: 0.03,
        responseTime: 0.08,
      },
    },
  };
  const a = airborne(opts),
    b = airborne(opts);
  const start = { ...automatic, starter: true, gear: 0, throttle: 0 };
  for (let i = 0; i < 8; i++) applyVehicle(a.world, a.vehicle, start, dt);
  const state = getVehicleState(a.vehicle);
  expect(state.shaftDrive!.running).toBeTrue();
  expect(state.shaftDrive!.opening).toBeGreaterThan(0);
  setVehicleState(b.vehicle, JSON.parse(JSON.stringify(state)));
  const stop = { ...start, starter: false, ignition: false };
  const t = applyVehicle(a.world, a.vehicle, stop, dt);
  expect(t.shaftDrive!.engine.running).toBeFalse();
  expect(applyVehicle(b.world, b.vehicle, stop, dt)).toEqual(t);
});

it('samples mixed pavement and soil through the rack, restores the tread and rolls back a rejected clutch command', () => {
  const doc = structuredClone(mixed);
  const o = doc.controllers[0]!.options;
  Reflect.deleteProperty(o, 'automatic');
  Object.assign(o, {
    gears: base.gears,
    torqueCurve: base.torqueCurve,
    shaftDrive: { ...settings, axleInertia: 0.5 },
  });
  const a = loadScenario(JSON.stringify(doc), 'json'),
    v = car(a, 'controller');
  const input = { ...automatic, steering: 0.15 };
  const before = snapshotScenario(a);
  expect(() =>
    applyVehicle(a.world, v, { ...input, clutch: 1.5 }, dt, a.soils.get('bed')!.soil)
  ).toThrow();
  expect(snapshotScenario(a)).toEqual(before);
  const advance = (s: LoadedScenario) => {
    const car0 = car(s, 'controller');
    const omega = getVehicleState(car0).wheelSpeeds;
    const t = applyVehicle(s.world, car0, input, dt, s.soils.get('bed')!.soil);
    checkBalance(t, omega);
    expect(t.shaftDrive!.roadTorques).toEqual(t.wheels.map((w) => w.combined!.axleTorque));
    return t;
  };
  advance(a);
  step(a.world, dt);
  const b = restoreScenario(snapshotScenario(a));
  expect(advance(a)).toEqual(advance(b));
  step(a.world, dt);
  wasm(b.world, dt);
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
  expect(Math.abs(getVehicleSteeringState(a.world, v).position)).toBeGreaterThan(0);
}, 30000);

it('rejects conflicting topology, controls and nonphysical state before committing a single field', () => {
  for (const bad of [
    { frontDrive: 0.5 },
    { tireIntegration: 'implicit' },
    { automatic: {} },
    { efficiency: 0.75 },
    { drivetrainInertia: 0 },
    { shaftDrive: { ...settings, turbineInertia: 0 } },
    { shaftDrive: { ...settings, axleInertia: 1 } },
    { shaftDrive: { ...settings, gearbox: { ...settings.gearbox, gears: [1] } } },
    { shaftDrive: { ...settings, converter: { ...settings.converter, ports: ['a', 'b', 'c'] } } },
  ])
    expect(() => airborne({ ...base, ...bad } as VehicleOptions)).toThrow();
  const a = loadScenario(JSON.stringify(example), 'json'),
    v = car(a),
    state = getVehicleState(v),
    saved = snapshotScenario(a);
  for (const bad of [
    { time: -1 },
    { running: 2 },
    { speeds: [1, 2, 3, 4] },
    { selector: 4 },
    { opening: NaN },
    { gearbox: [1, 1, 1, 0, 0, 0, 0] },
  ]) {
    const shaftDrive = { ...state.shaftDrive!, ...bad };
    expect(() =>
      setVehicleState(v, { ...state, wheelSpeeds: [8, 7, 6, 5], shaftDrive } as typeof state)
    ).toThrow();
  }
  for (const command of [{ starter: true }, { ignition: 1 }, { clutch: -1 }]) {
    expect(() =>
      applyVehicle(a.world, v, { ...automatic, ...command } as typeof automatic, dt)
    ).toThrow();
  }
  expect(snapshotScenario(a)).toEqual(saved);
});
