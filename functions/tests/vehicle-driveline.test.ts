import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import example from '../../examples/vehicle-driveline.json' with { type: 'json' };
import {
  addBody,
  applyVehicle,
  createVehicle,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getVehicleState,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setAngularVelocity,
  setVehicleState,
  snapshotScenario,
  step,
  stepShaftDriveline,
  type LoadedScenario,
  type ShaftDrivelineStand,
  type VehicleOptions,
} from '../src/index';

const dt = 0.001;
const options = example.controllers[0]!.options as unknown as VehicleOptions;
const settings = options.shaftDrive!;
const stock = settings.driveline!;
const rear = { rear: { ratio: 0.2, carrierInertia: 0.6, lockingTorque: 100 } };
const unequal = {
  front: { ratio: 0.25, shaftInertia: 0.25, carrierInertia: 0.54, lockingTorque: 80 },
  rear: { ratio: 0.2, shaftInertia: 0.32, carrierInertia: 0.54, lockingTorque: 80 },
  centerLockingTorque: 60,
};
const stand: ShaftDrivelineStand = {
  frontDrive: 0.5,
  outputInertia: 0.5,
  wheelInertia: 1.2,
  driveline: stock,
};
const fixtures = readFileSync(new URL('./fixtures/chrono-driveline.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const driver = { throttle: 1, brake: 0, steering: 0.18, gear: 1 };
function car(scene: LoadedScenario) {
  const c = scene.controllers.get('road');
  if (c?.type !== 'wheeled') throw new Error('expected wheeled controller');
  return c.vehicle;
}

for (const [mode, driveline] of [rear, stock, unequal].entries()) {
  it(
    'matches measured Chrono HMMWV ' +
      ['rear', '4WD', 'unequal reductions'][mode] +
      ' shaft and spindle reactions',
    () => {
      const native = fixtures.filter((r) => r[0] === mode);
      expect(native.length).toBe(36);
      // Start each control from measured entering speeds. The external probe
      // also checks the complete continuous trajectories without reseeding.
      for (const tick of [1, 7, 10, 13, 15, 19, 23, 25, 30, 34]) {
        const row = native[tick - 1]!;
        const wheelSpeeds = tick === 1 ? [0, 0, 0, 0] : native[tick - 2]!.slice(11, 15);
        const front = row[3]!,
          rear = row[4]!,
          center = row[5]!;
        const result = stepShaftDriveline(
          { ...stand, frontDrive: mode ? 0.5 : 0, driveline },
          {
            wheelSpeeds,
            inputTorque: row[2]!,
            roadTorques: row.slice(6, 10),
            differentialLocks: mode ? { front, rear, center } : { rear },
          },
          dt
        );
        const measured = [result.shaftSpeed, ...result.wheelSpeeds, ...result.driveTorques];
        measured.forEach((value, i) => expect(value).toBeCloseTo(row[i + 10]!, 7));
        const sum = [0, 0, 0];
        for (const g of [result.frontConical, result.rearConical])
          if (g) {
            expect(g.carrierSpeed * g.carrierTorque + g.shaftSpeed * g.shaftTorque).toBeCloseTo(
              0,
              8
            );
            g.housingMoment.forEach((value, i) => {
              sum[i]! += value;
            });
          }
        expect(sum[0]!).toBeCloseTo(row[20]!, 7);
        expect(sum[1]!).toBeCloseTo(-row[21]!, 7);
        expect(sum[2]!).toBeCloseTo(-row[19]!, 7);
      }
    },
    30000
  );
}

it('reflects both inertias at a single driven axle and modulates a passive pack through slip, lock and release', () => {
  const base = { ...stand, frontDrive: 1, driveline: { front: rear.rear } };
  const impulse = { inputTorque: 380, wheelSpeeds: [0, 0, 0, 0], roadTorques: [0, 0, 0, 0] };
  const initial = stepShaftDriveline(base, impulse, dt);
  const shaft = (dt * 380) / (0.5 + 0.2 ** 2 * (0.6 + 2 * 1.2));
  expect(initial.shaftSpeed).toBeCloseTo(shaft, 12);
  expect(initial.wheelSpeeds[0]).toBeCloseTo(0.2 * shaft, 12);
  expect(initial.wheelSpeeds[3]).toBe(0);
  const loaded = {
    ...impulse,
    inputTorque: 0,
    wheelSpeeds: [-1, 1, 0, 0],
    differentialLocks: { front: 0.35 },
  };
  const slipping = stepShaftDriveline(base, loaded, dt);
  expect(slipping.frontClutch?.status).toBe('slipping');
  expect(slipping.driveTorques[0]).toBeCloseTo(35, 11);
  expect(slipping.driveTorques[1]).toBeCloseTo(-35, 11);
  const locked = stepShaftDriveline(base, { ...loaded, wheelSpeeds: [-0.01, 0.01, 0, 0] }, dt);
  expect(locked.frontClutch?.status).toBe('locked');
  expect(locked.driveTorques[0]).toBeCloseTo(12, 11);
  const open = stepShaftDriveline(
    base,
    { ...impulse, wheelSpeeds: slipping.wheelSpeeds, inputTorque: 0 },
    dt
  );
  expect(open.frontClutch?.status).toBe('released');
  expect(open.wheelSpeeds[0]).toBeCloseTo(slipping.wheelSpeeds[0]!, 12);
});

it('locks propeller rates rather than axle rates and honors each carrier inertia', () => {
  const base = { ...stand, driveline: unequal };
  const command = {
    inputTorque: 380,
    wheelSpeeds: [0, 0, 0, 0],
    roadTorques: [0, 0, 0, 0],
    differentialLocks: { center: 1 },
  };
  const a = stepShaftDriveline(base, command, dt);
  expect(a.centerClutch!.status).toBe('locked');
  expect(a.frontConical!.shaftSpeed).toBeCloseTo(a.rearConical!.shaftSpeed, 11);
  expect(a.frontConical!.carrierSpeed / a.rearConical!.carrierSpeed).toBeCloseTo(1.25, 11);
  const b = stepShaftDriveline(
    { ...base, driveline: { ...unequal, front: { ...unequal.front, carrierInertia: 0.73 } } },
    command,
    dt
  );
  expect(b.shaftSpeed).toBeLessThan(a.shaftSpeed);
  const equivalent = 0.5 + 0.25 + 0.32 + (0.73 + 2 * 1.2) * 0.25 ** 2 + (0.54 + 2 * 1.2) * 0.2 ** 2;
  expect(b.shaftSpeed).toBeCloseTo((dt * 380) / equivalent, 12);
});

it('balances rotor and housing angular momentum about moving orthogonal axes in free flight', () => {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const chassis = addBody(world, { type: 'dynamic', mass: 900, inertia: [150, 150, 150] });
  const v = createVehicle(world, chassis, options);
  setAngularVelocity(world, chassis, [0, 2, 0]);
  const initial = [0, 300, settings.initialSpeed * options.drivetrainInertia!];
  for (let i = 0; i < 6; i++) {
    const t = applyVehicle(
      world,
      v,
      { ...driver, differentialLocks: { front: 0.25, center: 1 } },
      dt
    );
    const spin = t.spinTransport!;
    expect(spin.longitudinal!.transportTorque[0]).toBeLessThan(-1);
    expect(Math.abs(t.shaftDrive!.longitudinalHousingTorque!)).toBeGreaterThan(1);
    step(world, dt);
    const w = getAngularVelocity(world, chassis);
    for (let j = 0; j < 3; j++)
      expect(w[j]! * 150 + spin.angularMomentum[j]!).toBeCloseTo(initial[j]!, 9);
  }
}, 30000);

it('runs the loaded conical drive after a JSON to YAML restart and releases live clutch commands', () => {
  const json = loadScenario(JSON.stringify(example), 'json');
  const a = loadScenario(serializeScenario(json.scenario, 'yaml'), 'yaml');
  const v = car(a);
  const start = getVehicleState(v);
  expect(start.spinAxes).toHaveLength(18);
  expect(start.shaftDrive!.speeds).toEqual([220, 200, 100, 100, 100, 20, 20]);
  const run = (s: LoadedScenario, active: boolean, advance = step) => {
    const t = applyVehicle(
      s.world,
      car(s),
      { ...driver, ...(active && { differentialLocks: { rear: 0.7, front: 1, center: 0.75 } }) },
      dt
    );
    advance(s.world, dt);
    return t;
  };
  run(a, false);
  const wheelSpeeds = getVehicleState(v).wheelSpeeds;
  const t = run(a, true);
  expect(t.shaftDrive!.centerClutch!.modulation).toBe(0.75);
  expect(t.wheels.every((w) => w.contact && w.spindle)).toBe(true);
  // Cutting the driveline at the transmission output and applying its
  // measured reaction must reproduce the same spindle torques.
  const replay = stepShaftDriveline(
    stand,
    {
      wheelSpeeds,
      inputTorque: t.shaftDrive!.gearbox.torques[1]!,
      roadTorques: t.shaftDrive!.roadTorques,
      differentialLocks: { rear: 0.7, front: 1, center: 0.75 },
    },
    dt
  );
  for (const [i, w] of t.wheels.entries()) {
    expect(w.driveTorque).toBeCloseTo(replay.driveTorques[i]!, 7);
    expect(w.angularSpeed).toBeCloseTo(replay.wheelSpeeds[i]!, 8);
  }
  const b = restoreScenario(snapshotScenario(a));
  const wasm = createWasmStepper();
  for (const active of [true, false, true, false]) {
    const first = run(a, active);
    expect(first).toEqual(run(b, active, wasm));
    if (!active) expect(first.shaftDrive!.centerClutch!.status).toBe('released');
    const d = first.shaftDrive!;
    expect(d.center!.speed).toBeCloseTo(0, 9);
    expect(d.roadTorques).toEqual(first.wheels.map((w) => w.spindle!.axleTorque));
  }
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
}, 30000);

it('rejects invalid reductions, mismatched branches and missing locks before committing a wheel step', () => {
  const input = { wheelSpeeds: [0, 0, 0, 0], roadTorques: [0, 0, 0, 0], inputTorque: 0 };
  for (const bad of [
    { ...stock, front: { ...stock.front!, ratio: 0 } },
    { ...stock, rear: { ...stock.rear!, ratio: 1 } },
    { ...stock, rear: { ...stock.rear!, carrierInertia: -1 } },
    { ...stock, front: rear.rear },
    rear,
  ])
    expect(() => stepShaftDriveline({ ...stand, driveline: bad }, input, dt)).toThrow();
  expect(() =>
    stepShaftDriveline(
      { ...stand, driveline: rear, frontDrive: 0 },
      {
        ...input,
        differentialLocks: { front: 1 },
      },
      dt
    )
  ).toThrow();
  const scene = loadScenario(JSON.stringify(example), 'json');
  const v = car(scene);
  expect(() =>
    createVehicle(scene.world, v.chassis, {
      ...options,
      shaftDrive: { ...settings, limitedSlipTorque: 1 },
    })
  ).toThrow();
  const before = snapshotScenario(scene);
  expect(() =>
    applyVehicle(scene.world, v, { ...driver, differentialLocks: { front: 1, rear: 1.01 } }, dt)
  ).toThrow();
  expect(() =>
    setVehicleState(v, { ...getVehicleState(v), spinAxes: Array(15).fill(1) })
  ).toThrow();
  expect(snapshotScenario(scene)).toEqual(before);
});
