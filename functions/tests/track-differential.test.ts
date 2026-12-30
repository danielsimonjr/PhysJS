import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import example from '../../examples/track-differential.json' with { type: 'json' };
import soil from '../../examples/soil.json' with { type: 'json' };
import {
  addBody,
  advancePowertrain,
  applyTrackedVehicle,
  createMappedPowertrain,
  createTrackedVehicle,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  loadScenario,
  restoreScenario,
  serializeScenario,
  snapshotScenario,
  step,
  trackDifferential,
  type LoadedScenario,
  type TrackedVehicleInput,
} from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';

const dt = 0.005,
  options = example.controllers[0]!.options;
const native = readFileSync(
  new URL('./fixtures/chrono-track-differential.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(',').map(Number));
const drive = { throttle: 1, steering: 0 };

it('matches M113 steering, pivot, signed reversal, ramp shoulders and opposed speeds', () => {
  expect(native.length).toBe(196);
  for (const row of native) {
    const d = trackDifferential({
      maxBias: row[0] ? 3 : 1,
      steering: -row[5]!,
      gyration: !!row[6],
      torque: row[7]!,
      leftSpeed: row[8]!,
      rightSpeed: row[9]!,
    });
    expect(d.speed).toBeCloseTo(-row[10]!, 12);
    expect(d.leftTorque).toBeCloseTo(row[11]!, 10);
    expect(d.rightTorque).toBeCloseTo(row[12]!, 10);
    if (!row[5]) expect(d.leftTorque + d.rightTorque).toBeCloseTo(d.inputTorque, 10);
  }
});

it('replays both loaded Chrono rotor stands through a CVT sweep, two pivots and coast', () => {
  for (const mode of [0, 1]) {
    const p = createMappedPowertrain(options.driveline.powertrain);
    const rows = native.filter((r) => r[0] === mode && r[1] === 1);
    let index = 0,
      leftSpeed = 0,
      rightSpeed = 0,
      speed = 0;
    for (let i = 0; i < 500; i++) {
      const throttle = i < 320 ? 1 : i < 430 ? 0.65 : 0;
      const steering =
        i < 80 ? 0 : i < 160 ? -0.45 : i < 260 ? 0.6 : i < 360 ? -1 : i < 430 ? 1 : 0;
      const t = advancePowertrain(p, { speed, throttle, gear: 'auto' }, dt);
      const d = trackDifferential({
        leftSpeed,
        rightSpeed,
        torque: t.outputTorque,
        maxBias: mode ? 3 : 1,
        steering,
        gyration: i >= 260 && i < 430,
      });
      speed = d.speed;
      leftSpeed += (dt * (d.leftTorque - 40)) / options.inertia;
      rightSpeed += (dt * (d.rightTorque - 100)) / options.inertia;
      const r = rows[index];
      if (r && r[2] === i + 1) {
        expect(speed).toBeCloseTo(-r[10]!, 8);
        expect(d.inputTorque).toBeCloseTo(r[7]!, 6);
        expect(d.leftTorque).toBeCloseTo(r[11]!, 5);
        expect(d.rightTorque).toBeCloseTo(r[12]!, 5);
        expect(leftSpeed).toBeCloseTo(-r[18]!, 8);
        expect(rightSpeed).toBeCloseTo(-r[19]!, 8);
        expect((t.rpm * Math.PI) / 30).toBeCloseTo(r[20]!, 8);
        expect(t.engineTorque).toBeCloseTo(r[21]!, 10);
        index++;
      }
    }
    expect(index).toBe(29);
  }
});

it('biases drive before steering, preserves signed external work and holds a braked side', () => {
  const world = createWorld({ dims: 3 });
  const b = addBody(world, { type: 'dynamic', mass: 2000, inertia: [1200, 1200, 1200] });
  const v = createTrackedVehicle(world, b, { ...options, driveline: { maxBias: 3 } });
  v.left.angularVelocity = 2;
  v.right.angularVelocity = 3;
  const t = applyTrackedVehicle(world, v, { throttle: 0.2, steering: 0.75, gyration: true }, dt);
  expect(t.left.driveTorque).toBe(900);
  expect(t.right.driveTorque).toBe(-150);
  expect(t.differential).toEqual({
    speed: 2.5,
    bias: 3,
    inputTorque: 1200,
    leftTorque: 900,
    rightTorque: -150,
    inputPower: 3000,
    outputPower: 1350,
  });
  expect(v.left.angularVelocity).toBeCloseTo(2 + (dt * 900) / options.inertia, 12);
  expect(v.right.angularVelocity).toBeCloseTo(3 - (dt * 150) / options.inertia, 12);
  v.left.angularVelocity = v.right.angularVelocity = 0;
  const reverse = applyTrackedVehicle(world, v, { ...drive, throttle: -0.5, leftBrake: 1 }, dt);
  expect(reverse.left.driveTorque).toBe(-1500);
  expect(reverse.left.brakeTorque).toBe(1500);
  expect(v.left.angularVelocity).toBe(0);
  expect(v.right.angularVelocity).toBeLessThan(0);
  expect(reverse.powertrain).toBeUndefined();
});

function tracks(s: LoadedScenario) {
  const c = s.controllers.get('tracks');
  if (c?.type !== 'tracked') throw Error('expected tracked chassis');
  return c;
}
it('steers on rigid ground, retaining sampled mean speed and transmission history across both steppers', () => {
  const a = loadScenario(JSON.stringify(example));
  let b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  const wasm = createWasmStepper(),
    v = tracks(a).vehicle;
  let sample = 0;
  for (let i = 0; i < 18; i++) {
    const command: TrackedVehicleInput = {
      throttle: 0.8,
      steering: 0.75,
      gyration: i >= 6,
      gear: i < 10 ? 'auto' : i < 13 ? 0 : -1,
    };
    const w = [v.left.angularVelocity, v.right.angularVelocity];
    const t = applyTrackedVehicle(a.world, v, command, dt);
    expect(applyTrackedVehicle(b.world, tracks(b).vehicle, command, dt)).toEqual(t);
    expect(t.powertrain!.cvt!.speed).toBe(Math.abs(sample));
    sample = t.differential!.speed;
    for (const [j, s] of [t.left, t.right].entries()) {
      expect(s.normalLoad).toBeGreaterThan(0);
      expect((options.inertia * (s.angularVelocity - w[j]!)) / dt).toBeCloseTo(
        s.driveTorque + s.brakeTorque - options.radius * s.traction,
        8
      );
    }
    step(a.world, dt);
    wasm(b.world, dt);
    if (i === 5) expect(getAngularVelocity(a.world, v.chassis)[1]).toBeGreaterThan(0);
    if (i === 5 || i === 11 || i === 14) b = restoreScenario(snapshotScenario(b));
  }
  expect(v.powertrain!.state.gear).toBe(-1);
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
}, 30000);

it('commits one mapped update after the soil iterations and rolls back an invalid belt', () => {
  const c = example.controllers[0]!;
  const s = loadScenario(
    JSON.stringify({
      ...example,
      instances: example.instances.slice(1),
      controllers: [{ ...c, soil }],
    })
  );
  const { vehicle: v, soil: grid } = tracks(s);
  const first = applyTrackedVehicle(s.world, v, drive, dt, grid);
  expect(first.differential!.inputTorque).toBe(0);
  expect(first.left.normalLoad).toBeGreaterThan(0);
  step(s.world, dt);
  expect(grid!.time).toBe(dt);
  const saved = snapshotScenario(s);
  const b = restoreScenario(saved);
  v.right.distance = Infinity;
  expect(() => applyTrackedVehicle(s.world, v, drive, dt, grid)).toThrow();
  v.right.distance = first.right.distance;
  expect(snapshotScenario(s)).toEqual(saved);
  const t = applyTrackedVehicle(s.world, v, drive, dt, grid);
  expect(t.differential!.inputTorque).toBeCloseTo((0.8 * 330) / 0.1708, 10);
  expect(t.left.traction).toBeGreaterThan(0);
  expect(applyTrackedVehicle(b.world, tracks(b).vehicle, drive, dt, tracks(b).soil)).toEqual(t);
  expect(snapshotScenario(b)).toEqual(snapshotScenario(s));
}, 30000);

it('rejects invalid transmission and differential commands, and preserves older checkpoints', () => {
  const s = loadScenario(JSON.stringify(example)),
    v = tracks(s).vehicle;
  const p = options.driveline.powertrain;
  const physical = {
    ...p,
    automatic: { ...p.automatic, clutchTorque: 80 },
    outputInertia: 12,
    drivetrainInertia: 0.1,
  };
  const saved = snapshotScenario(s);
  for (const driveline of [
    { maxBias: 0.9 },
    { maxBias: NaN },
    { maxBias: 2, powertrain: physical },
    { maxBias: 1, invalid: 2 },
  ])
    expect(() => createTrackedVehicle(s.world, v.chassis, { ...options, driveline })).toThrow();
  for (const command of [
    { gear: 2 },
    { gear: null },
    { gyration: 1 },
    { throttle: -1 },
    { steering: 2 },
  ])
    expect(() =>
      applyTrackedVehicle(s.world, v, { ...drive, ...command } as TrackedVehicleInput, dt)
    ).toThrow();
  expect(snapshotScenario(s)).toEqual(saved);
  type Data = {
    controllers: Map<string, { powertrain?: { feedbackSpeed: number; state: { gear: number } } }>;
  };
  for (const invalid of ['missing', 'gear', 'feedback']) {
    const file = decodeEnvelope(saved) as Data;
    const c = file.controllers.get('tracks')!;
    if (invalid === 'missing') delete c.powertrain;
    if (invalid === 'gear') c.powertrain!.state.gear = 3;
    if (invalid === 'feedback') c.powertrain!.feedbackSpeed = Infinity;
    expect(() => restoreScenario(encodeEnvelope(file))).toThrow();
  }
  const c = example.controllers[0]!;
  const legacy = loadScenario(
    JSON.stringify({
      ...example,
      controllers: [{ ...c, options: { ...options, driveline: undefined } }],
    })
  );
  const bytes = snapshotScenario(legacy);
  const old = decodeEnvelope(bytes) as Data;
  const record = old.controllers.get('tracks')!;
  expect(Object.keys(record).sort()).toEqual(['left', 'right', 'time', 'type']);
  expect(snapshotScenario(restoreScenario(bytes))).toEqual(bytes);
  expect(() =>
    applyTrackedVehicle(legacy.world, tracks(legacy).vehicle, { ...drive, gyration: true }, dt)
  ).toThrow();
  record.powertrain = (decodeEnvelope(saved) as Data).controllers.get('tracks')!.powertrain!;
  expect(() => restoreScenario(encodeEnvelope(old))).toThrow();
});

it('resumes a timed automatic shift and applies mapped engine braking to both tracks', () => {
  const c = example.controllers[0]!;
  const powertrain = {
    gears: [2, 1],
    reverseRatio: 2,
    finalDrive: 1,
    efficiency: 1,
    torqueCurve: [
      [0, 100],
      [1000, 100],
    ],
    automatic: {
      closedThrottle: [
        [0, -4],
        [1000, -4],
      ],
      shiftBands: [
        [0, 12],
        [6, 200],
      ],
      shiftTime: 2 * dt,
    },
  };
  const recipe = {
    ...example,
    instances: example.instances.slice(1),
    controllers: [{ ...c, options: { ...options, driveline: { maxBias: 1, powertrain } } }],
  };
  const s = loadScenario(JSON.stringify(recipe));
  const v = tracks(s).vehicle;
  v.left.angularVelocity = v.right.angularVelocity = 3;
  function tick(scene: LoadedScenario, throttle = 0) {
    const t = applyTrackedVehicle(
      scene.world,
      tracks(scene).vehicle,
      { throttle, steering: 0 },
      dt
    );
    step(scene.world, dt);
    return t;
  }
  expect(tick(s, 1).differential!.inputTorque).toBe(0);
  expect(tick(s).differential!.inputTorque).toBe(200);
  const shift = tick(s).powertrain!;
  expect(shift.gear).toBe(2);
  expect(shift.state.shiftRemaining).toBe(dt);
  const restored = restoreScenario(snapshotScenario(s));
  const wait = tick(s);
  expect(Math.abs(wait.differential!.inputTorque)).toBe(0);
  expect(tick(restored)).toEqual(wait);
  const brake = tick(s);
  expect(tick(restored)).toEqual(brake);
  expect(brake.left.driveTorque).toBe(-2);
  expect(brake.right.driveTorque).toBe(-2);
  expect(brake.differential!.outputPower).toBeLessThan(0);
  expect(snapshotScenario(restored)).toEqual(snapshotScenario(s));
});
