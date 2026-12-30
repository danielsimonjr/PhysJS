import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import cfg from '../../examples/vehicle-powertrain.json';
import {
  addBody,
  advancePowertrain,
  applyVehicle,
  checksum,
  createMappedPowertrain,
  createVehicle,
  createWasmStepper,
  createWorld,
  getPosition,
  getVehicleState,
  loadScenario,
  previewPowertrain,
  restoreScenario,
  serializeScenario,
  setBodyEnabled,
  setPowertrainState,
  setVehicleState,
  snapshotScenario,
  step,
  uptRotation,
  type LoadedScenario,
  type VehicleOptions,
} from '../src/index';

const { torqueCurve, gears, reverseRatio, finalDrive, efficiency, drivetrainInertia, automatic } =
  cfg;
const { closedThrottle, shiftBands, maxRpm } = automatic;
const simple = {
  torqueCurve,
  gears,
  reverseRatio,
  finalDrive,
  efficiency,
  automatic: { closedThrottle, shiftBands, maxRpm },
};
const physical = { ...simple, automatic, drivetrainInertia, outputInertia: 1.2 };
const vehicleOptions = cfg as unknown as VehicleOptions;
const dt = 0.005,
  rpm = 30 / Math.PI;
const wasm = createWasmStepper();
const rows = (kind: string) =>
  readFileSync(new URL('./fixtures/chrono-powertrain-' + kind + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
function check(actual: number[], expected: number[]) {
  expect(actual.length).toBe(expected.length);
  for (const [i, x] of actual.entries()) expect(x).toBeCloseTo(expected[i]!, 8);
}

it('synchronizes native engine and gearbox samples through equality, overrun, neutral, reverse and manual hold', () => {
  const ref = rows('map');
  expect(ref).toHaveLength(56);
  const p = createMappedPowertrain(simple);
  for (const r of ref) {
    const j = r[1]!,
      speed = r[2]!,
      throttle = r[3]!;
    const gear =
      j < 23 ? 'auto' : j < 30 ? 0 : j < 37 ? -1 : j < 44 ? 'auto' : 1 + Math.floor((j - 44) / 4);
    const before = p.state;
    const preview = previewPowertrain(p, { speed, throttle, gear }, 0.01);
    expect(p.state).toBe(before);
    const v = advancePowertrain(p, { speed, throttle, gear }, 0.01);
    expect(v).toEqual(preview);
    check([v.gear, v.rpm / rpm, v.state.shaftSpeed, v.engineTorque, v.outputTorque], r.slice(4));
    if (gear === 0) expect(v.outputTorque).toBe(0);
    if (j === 0) expect(v.outputTorque).toBe(0);
    if (j === 1) expect(v.outputTorque).toBe(4 * before.engineTorque);
  }
});

it('tracks both native shaft trajectories and closes the rotor, load and clutch energy balance', () => {
  const ref = rows('drive');
  expect(ref).toHaveLength(142);
  for (const mode of [1, 2]) {
    const p = createMappedPowertrain(mode === 1 ? simple : physical);
    const trace = ref.filter((r) => r[0] === mode);
    const shifts = [];
    let angle = 0,
      speed = 0,
      maxEnergyError = 0;
    for (let i = 0; i < (mode === 1 ? 620 : 1720); i++) {
      const throttle = i < (mode === 1 ? 180 : 200) ? 1 : 0;
      const drag = mode === 1 && i >= 220 ? -75 : 0;
      const entering = speed,
        rotor = p.state.rotorSpeed;
      const v = advancePowertrain(
        p,
        {
          speed,
          throttle,
          gear: 'auto',
          ...(mode === 2 && { clutch: i < 10 ? 0 : i < 25 ? 0.25 : 1 }),
        },
        dt
      );
      if (v.shifted) shifts.push(i);
      speed += (dt * (v.outputTorque + drag)) / 1.2;
      angle += dt * speed;
      if (mode === 2) {
        const free = rotor! + (dt * v.engineTorque) / drivetrainInertia;
        const delta =
          0.5 * drivetrainInertia * (free ** 2 - v.state.rotorSpeed! ** 2) +
          0.6 * (entering ** 2 - speed ** 2);
        maxEnergyError = Math.max(maxEnergyError, Math.abs(delta - v.slipWork));
        expect(Math.abs(v.inputTorque)).toBeLessThanOrEqual(automatic.clutchTorque * v.engagement);
        if (i === 84) expect(v.outputTorque).toBe(0);
        if (i === 92) expect(v.engagement).toBeCloseTo(0.5, 13);
      }
      if (trace[0]?.[1] === i)
        check(
          [
            entering,
            throttle,
            v.gear,
            v.rpm / rpm,
            v.state.shaftSpeed,
            v.engineTorque,
            v.outputTorque,
            v.engagement,
            speed,
            angle,
            v.state.rotorSpeed ?? 0,
            drag,
          ],
          trace.shift()!.slice(2)
        );
    }
    expect(trace).toHaveLength(0);
    expect(shifts).toEqual(mode === 1 ? [33, 100, 451, 585] : [84, 166, 1411]);
    expect(maxEnergyError).toBeLessThan(1e-9);
  }
});

it('couples four real wheel inertias to the engine, without adding the rotor inertia twice', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(w, { type: 'dynamic', mass: 1200, inertia: [500, 800, 500] });
  const v = createVehicle(w, body, vehicleOptions);
  const samples = rows('drive').filter((r) => r[0] === 2 && r[1]! < 100);
  for (let i = 0; i < 100; i++) {
    const t = applyVehicle(
      w,
      v,
      { gear: 'auto', throttle: 1, brake: 0, steering: 0, clutch: i < 10 ? 0 : i < 25 ? 0.25 : 1 },
      dt
    );
    const power = t.powertrain!;
    expect(t.wheels.reduce((a, b) => a + b.driveTorque, 0)).toBeCloseTo(power.outputTorque, 10);
    if (samples[0]?.[1] === i) {
      const r = samples.shift()!;
      check(
        [
          power.gear,
          power.outputTorque,
          power.engagement,
          t.wheels[0]!.angularSpeed!,
          t.wheels[0]!.angle!,
          power.state.rotorSpeed!,
        ],
        [r[4]!, r[8]!, r[9]!, r[10]!, r[11]!, r[12]!]
      );
    }
    (i % 2 === 0 ? step : wasm)(w, dt);
  }
  expect(samples).toHaveLength(0);
  const state = getVehicleState(v);
  const wheelMomentum = 1.2 * state.wheelSpeeds[0]!;
  const rotorChange = drivetrainInertia * (state.powertrain!.rotorSpeed! - automatic.initialSpeed);
  expect(uptRotation(w, body).angularMomentum[0]! + wheelMomentum + rotorChange).toBeCloseTo(0, 7);
}, 30000);

function car(s: LoadedScenario) {
  const c = s.controllers.get('road');
  if (c?.type !== 'wheeled') throw Error('missing car');
  return c.vehicle;
}

it('restores a shift in progress on a loaded vehicle through named YAML, JSON and binary state', () => {
  const text = readFileSync(
    new URL('../../examples/vehicle-automatic.yaml', import.meta.url),
    'utf8'
  );
  const yaml = loadScenario(text, 'yaml');
  const scene = loadScenario(serializeScenario(yaml.scenario, 'json'), 'json');
  const v = car(scene),
    s = getVehicleState(v);
  setVehicleState(v, { ...s, powertrain: { ...s.powertrain!, shaftSpeed: 281 } });
  const tick = (scene: LoadedScenario, advance: typeof step) => {
    const t = applyVehicle(
      scene.world,
      car(scene),
      { throttle: 1, brake: 0, steering: 0, gear: 'auto' },
      dt
    );
    advance(scene.world, dt);
    return t;
  };
  const first = tick(scene, step);
  expect(first.powertrain!.state.shiftRemaining).toBeCloseTo(0.0375, 12);
  expect(first.wheels[0]!.contact!.normalLoad).toBeGreaterThan(0);
  const b = restoreScenario(snapshotScenario(scene));
  for (let i = 0; i < 48; i++) expect(tick(scene, step)).toEqual(tick(b, wasm));
  expect(checksum(scene.world)).toBe(checksum(b.world));
  expect(getVehicleState(v)).toEqual(getVehicleState(car(b)));
  expect(getPosition(scene.world, v.chassis)[2]!).toBeGreaterThan(0);
}, 30000);

it('rejects inconsistent maps, pressure, state and wheel overflow before updating the controller', () => {
  for (const bad of [
    {
      closedThrottle: [
        [0, 1],
        [0, 2],
      ],
    },
    { shiftBands: [[1, 2]] },
    { shiftTime: -0.1 },
    { clutchTorque: 0 },
  ]) {
    expect(() =>
      createMappedPowertrain({ ...physical, automatic: { ...automatic, ...bad } })
    ).toThrow();
  }
  expect(() => createMappedPowertrain({ ...simple, drivetrainInertia: 1 })).toThrow();
  const p = createMappedPowertrain(physical),
    initial = p.state;
  expect(() => setPowertrainState(p, { ...initial, gear: 9 })).toThrow();
  expect(() => setPowertrainState(p, { ...initial, shiftRemaining: 0.2 })).toThrow();
  expect(p.state).toBe(initial);
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(w, { type: 'dynamic', mass: 1200, inertia: [500, 800, 500] });
  const v = createVehicle(w, body, vehicleOptions);
  const before = getVehicleState(v),
    hash = checksum(w);
  const command = { throttle: 1, gear: 'auto' as const, brake: 0, steering: 0 };
  expect(() =>
    setVehicleState(v, {
      ...before,
      powertrain: { ...before.powertrain!, clutchHeat: -1 },
      wheelSpeeds: [1, 2, 3, 4],
    })
  ).toThrow();
  expect(() => applyVehicle(w, v, { ...command, clutch: 2 }, dt)).toThrow();
  expect(getVehicleState(v)).toEqual(before);
  expect(checksum(w)).toBe(hash);
  const max = {
    ...before,
    wheelSpeeds: [1e307, 0, 0, 0],
    wheelAngles: [Number.MAX_VALUE, 0, 0, 0],
  };
  setVehicleState(v, max);
  expect(() => applyVehicle(w, v, command, 1)).toThrow();
  expect(getVehicleState(v)).toEqual(max);
  expect(checksum(w)).toBe(hash);
  setBodyEnabled(w, body, false);
  expect(() => applyVehicle(w, v, command, dt)).toThrow(/disabled/);
  expect(getVehicleState(v)).toEqual(max);
});

it('accounts for passive gear losses and slip in forward, reverse and back-driven motion', () => {
  for (const speed of [-100, -8, -0.1, 0, 0.2, 2, 50, 120]) {
    for (const gear of [-1, 0, 1, 2]) {
      const p = createMappedPowertrain({
        ...physical,
        efficiency: 0.8,
        automatic: { ...automatic, shiftTime: 0 },
      });
      const v = advancePowertrain(p, { gear, speed, throttle: 0.5 }, dt);
      const free = automatic.initialSpeed + (v.engineTorque * dt) / drivetrainInertia;
      const next = speed + (v.outputTorque * dt) / physical.outputInertia;
      const change =
        0.5 * drivetrainInertia * (free ** 2 - v.state.rotorSpeed! ** 2) +
        0.5 * physical.outputInertia * (speed ** 2 - next ** 2);
      expect(v.gearLoss!).toBeGreaterThanOrEqual(0);
      expect(change).toBeCloseTo(v.slipWork + v.gearLoss!, 9);
      if (gear === 0) expect(v.outputTorque).toBe(0);
      if (gear === 1 && speed === 120) expect(v.outputTorque).toBeLessThan(0);
      if (gear === -1 && speed === 0) expect(v.outputTorque).toBeLessThan(0);
    }
  }
});
