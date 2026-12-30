import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import example from '../../examples/vehicle-housing.json' with { type: 'json' };
import {
  addBody,
  applyTorque,
  applyVehicle,
  createVehicle,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getVehicleState,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setAxisLocks,
  setMassProperties,
  snapshotScenario,
  step,
  stepShaftDriveline,
  type LoadedScenario,
  type VehicleOptions,
} from '../src/index';

const dt = 0.001;
const settings = example.controllers[0]!.options as unknown as VehicleOptions;
const stand = {
  frontDrive: 0,
  outputInertia: 0.5,
  wheelInertia: 1.2,
  driveline: { rear: { carrierInertia: 0.6, ratio: 0.2, lockingTorque: 100 } },
};
const rest = { wheelSpeeds: [0, 0, 0, 0], roadTorques: [0, 0, 0, 0], inputTorque: 350 };
const direct = readFileSync(new URL('./fixtures/chrono-shaft-housing.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
for (const mode of [0, 1, 2, 3]) {
  const pitch = mode % 2 === 0;
  it(
    'matches Chrono moving gearbox with ' +
      (pitch ? 'pitch' : 'roll') +
      ' hinge and ' +
      (mode < 2 ? 'light' : 'heavy') +
      ' case',
    () => {
      const rows = direct.filter((row) => row[0] === mode);
      for (let i = 1; i < rows.length; i += 2) {
        const prev = rows[i - 1]!,
          row = rows[i]!;
        const bare = row[2]!,
          inputTorque = row[3]!,
          pulse = row[4]!;
        const housingInertia = pitch ? [bare + 5.4, 0, 0] : [0, 0, bare + 0.5];
        const housingTorque = pitch ? [pulse, 0, -inputTorque] : [0, 0, pulse - inputTorque];
        const wheelSpeeds = prev.slice(14, 18).map((w) => w - prev[10]!);
        const r = stepShaftDriveline(
          { ...stand, housingInertia },
          {
            inputTorque,
            wheelSpeeds,
            roadTorques: row.slice(6, 10),
            housingTorque,
            differentialLocks: { rear: row[5]! },
          },
          dt
        );
        const h = r.housing!;
        const wx = prev[10]! + dt * h.angularAcceleration[0]!;
        const wz = prev[11]! + dt * h.angularAcceleration[2]!;
        expect(wx).toBeCloseTo(row[10]!, 10);
        expect(wz).toBeCloseTo(row[11]!, 10);
        expect(r.shaftSpeed + wz).toBeCloseTo(row[12]!, 9);
        expect(r.rearConical!.carrierSpeed + wx).toBeCloseTo(row[13]!, 9);
        expect(r.rearConical!.housingMoment[0]).toBeCloseTo(row[18]!, 6);
        expect(r.rearConical!.housingMoment[2]).toBeCloseTo(row[19]!, 6);
        expect(r.rearClutch!.torques[0]).toBeCloseTo(row[20]!, 6);
        r.wheelSpeeds.forEach((w, j) => {
          expect(w + wx).toBeCloseTo(row[14 + j]!, 9);
          expect((w - wheelSpeeds[j]!) * 1200).toBeCloseTo(
            row[6 + j]! + r.driveTorques[j]! + h.wheelInertiaTorques[j]!,
            7
          );
        });
      }
    },
    30000
  );
}

it('reflects the bare housing through the bevel pair and preserves absolute spin of undriven wheels', () => {
  const bare = 12,
    group = 3,
    r = 0.2;
  const s = stepShaftDriveline({ ...stand, housingInertia: [bare + 5.4, 0, 0] }, rest, dt);
  const input = (dt * 350) / (0.5 + (group * r * r * bare) / (bare + group));
  const pitch = (-group * r * input) / (group + bare);
  expect(s.shaftSpeed).toBeCloseTo(input, 12);
  expect(s.housing!.angularAcceleration[0]! * dt).toBeCloseTo(pitch, 12);
  expect(s.wheelSpeeds[0]! + pitch).toBeCloseTo(0, 12);
  const axle = s.wheelSpeeds[2]! + pitch;
  expect(bare * pitch + group * axle).toBeCloseTo(0, 12);
  const energy = (bare * pitch * pitch + group * axle * axle + 0.5 * input * input) / 2;
  expect(energy).toBeCloseTo(0.5 * dt * 350 * input, 12);
  const fixed = stepShaftDriveline(stand, rest, dt);
  expect(fixed.housing).toBeUndefined();
  expect(fixed.shaftSpeed).toBeCloseTo(0.35 / 0.62, 12);
  expect(stepShaftDriveline({ ...stand, housingInertia: [0, 0, 0] }, rest, dt).wheelSpeeds).toEqual(
    fixed.wheelSpeeds
  );
});

const command = {
  gear: 1,
  throttle: 0.72,
  steering: 0.18,
  brake: 0.05,
  differentialLocks: { front: 0.45, rear: 0.2, center: 0.75 },
};
function car(s: LoadedScenario) {
  const c = s.controllers.get('road');
  if (c?.type !== 'wheeled') throw new Error('missing car');
  return c.vehicle;
}

it('couples existing external torque and loaded steering with a YAML Wasm checkpoint', () => {
  const a = loadScenario(JSON.stringify(example), 'json');
  const v = car(a);
  const b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  let replay = b;
  const wasm = createWasmStepper();
  for (let i = 0; i < 5; i++) {
    const omega = getAngularVelocity(a.world, v.chassis);
    const speeds = getVehicleState(v).wheelSpeeds;
    for (const s of [a, replay]) applyTorque(s.world, car(s).chassis, [70, -130, 170]);
    const report = applyVehicle(a.world, v, command, dt);
    expect(applyVehicle(replay.world, car(replay), command, dt)).toEqual(report);
    step(a.world, dt);
    wasm(replay.world, dt);
    const h = report.shaftDrive!.housing!;
    expect(h.shaftInertiaTorques).toHaveLength(14);
    expect(h.wheelInertiaTorques.some((t) => Math.abs(t) > 0.001)).toBe(true);
    const end = getAngularVelocity(a.world, v.chassis);
    h.angularAcceleration.forEach((alpha, j) =>
      expect(omega[j]! + dt * alpha).toBeCloseTo(end[j]!, 11)
    );
    report.wheels.forEach((w, j) => {
      expect(w.contact).toBeDefined();
      expect((w.angularSpeed! - speeds[j]!) * 1200).toBeCloseTo(
        w.driveTorque +
          w.brakeTorque! +
          report.shaftDrive!.roadTorques[j]! +
          h.wheelInertiaTorques[j]!,
        7
      );
    });
    if (i === 1) replay = restoreScenario(snapshotScenario(replay));
  }
  expect(snapshotScenario(a)).toEqual(snapshotScenario(replay));
}, 30000);

it('conserves rotor and chassis angular momentum through free steering and braking', () => {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(world, {
    type: 'dynamic',
    mass: 1000,
    inertia: [150, 150, 150],
    linearVelocity: [0, 0, 6.4],
    angularVelocity: [0, 1.5, 0],
  });
  const v = createVehicle(world, body, settings);
  const { shaftDrive, wheelSpeeds } = getVehicleState(v);
  const initial = [wheelSpeeds.reduce((s, w) => s + w * 1.2, 0), 225, 0];
  v.shaftDrive!.inertias.forEach((j, k) => {
    initial[k < 8 ? 2 : 0]! += j * shaftDrive!.speeds[k]!;
  });
  for (let i = 0; i < 4; i++) {
    const t = applyVehicle(
      world,
      v,
      { ...command, steering: 0.08 * i, nextSteering: 0.08 * (i + 1) },
      dt
    );
    step(world, dt);
    const omega = getAngularVelocity(world, body);
    initial.forEach((value, k) =>
      expect(150 * omega[k]! + t.spinTransport!.angularMomentum[k]!).toBeCloseTo(value, 8)
    );
  }
}, 30000);

it('projects angular locks, damping and rotor initialization into the same moving bearing frame', () => {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(world, {
    type: 'dynamic',
    mass: 1000,
    inertia: [120, 140, 150],
    linearVelocity: [0, 0, 6.4],
    angularVelocity: [2, 0, 0],
    angularDamping: 1.5,
  });
  setAxisLocks(world, body, { rotation: [false, true, true] });
  const v = createVehicle(world, body, settings);
  expect(getVehicleState(v).wheelSpeeds[0]).toBeCloseTo((6.4 - 0.4 * 2) / 0.32 - 2, 10);
  applyTorque(world, body, [15, -200, 70]);
  const t = applyVehicle(world, v, { ...command, steering: 0 }, dt);
  step(world, dt);
  const alpha = t.shaftDrive!.housing!.angularAcceleration;
  expect(alpha[1]).toBeCloseTo(0, 12);
  expect(alpha[2]).toBeCloseTo(0, 12);
  expect(getAngularVelocity(world, body)[0]).toBeCloseTo(2 + alpha[0]! * dt, 12);
}, 30000);

it('rejects underweight housings, missing transport and invalid stand loads atomically', () => {
  for (const housingInertia of [
    [5.4, 0, 0],
    [0, 0, -1],
    [0, 0, 0.1],
  ])
    expect(() => stepShaftDriveline({ ...stand, housingInertia }, rest, dt)).toThrow();
  expect(() => stepShaftDriveline(stand, { ...rest, housingTorque: [1, 2, 3] }, dt)).toThrow();
  const s = loadScenario(JSON.stringify(example), 'json');
  const v = car(s);
  expect(() => createVehicle(s.world, v.chassis, { ...settings, spinTransport: false })).toThrow();
  setMassProperties(s.world, v.chassis, 1200, [3, 3, 3]);
  expect(() => createVehicle(s.world, v.chassis, settings)).toThrow();
  const before = snapshotScenario(s);
  expect(() => applyVehicle(s.world, v, command, dt)).toThrow();
  expect(snapshotScenario(s)).toEqual(before);
});
