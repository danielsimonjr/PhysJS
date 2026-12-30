import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import example from '../../examples/vehicle-shaft-flex.json' with { type: 'json' };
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
  type ShaftDrivelineInput,
  type ShaftDrivelineResult,
  type ShaftDrivelineStand,
  type ShaftFlexState,
  type VehicleOptions,
} from '../src/index';

const options = example.controllers[0]!.options as unknown as VehicleOptions;
const drive = options.shaftDrive!.driveline!;
const inputFlex = drive.inputFlex!;
const axle = { ratio: 0.2, carrierInertia: 0.6 };
const single = { rear: axle, inputFlex };
const zero = [0, 0, 0, 0];
const rest = { wheelSpeeds: zero, roadTorques: zero, inputTorque: 0 };
const two: ShaftDrivelineStand = {
  frontDrive: 0,
  driveline: single,
  outputInertia: 0.24,
  wheelInertia: 1.2,
};
const four: ShaftDrivelineStand = { ...two, frontDrive: 0.5, driveline: drive };
const controls = readFileSync(new URL('./fixtures/chrono-shaft-flex.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const dt = 0.001;

function fromNative(
  row: number[],
  fourWheel: boolean
): Pick<ShaftDrivelineInput, 'wheelSpeeds' | 'flexState'> {
  const state = (i: number) => ({ twist: row[i]!, rate: row[i + 1]! });
  return {
    wheelSpeeds: row.slice(10, 14),
    flexState: { input: state(14), ...(fourWheel && { front: state(17), rear: state(20) }) },
  };
}
for (const [mode, hz] of [
  [0, 1000],
  [1, 1000],
  [2, 1000],
  [2, 4000],
] as const) {
  it(
    'matches native HMMWV transmission and spring response, mode ' + mode + ' at ' + hz + ' Hz',
    () => {
      const rows = controls.filter((r) => r[0] === mode && r[1] === hz);
      expect(rows.length).toBe(14);
      const stand: ShaftDrivelineStand =
        mode === 0
          ? two
          : mode === 1
            ? four
            : { ...four, driveline: { ...drive, flexIntegration: 'sampled' } };
      // One millisecond windows across a pulse, a reversal and clutch changes.
      for (let i = 1; i < rows.length; i += 2) {
        const row = rows[i]!,
          ms = row[2]! - 1;
        const locks =
          mode === 2
            ? {
                front: +(ms >= 15 && ms < 42),
                rear: +(ms >= 35 && ms < 70),
                center: +(ms >= 25 && ms < 60),
              }
            : {};
        let state = fromNative(rows[i - 1]!, mode !== 0);
        let result!: ShaftDrivelineResult;
        for (let j = 0; j < hz / 1000; j++) {
          result = stepShaftDriveline(
            stand,
            {
              ...state,
              inputTorque: row[3]!,
              roadTorques: row.slice(4, 8),
              differentialLocks: locks,
            },
            1 / hz
          );
          state = { wheelSpeeds: result.wheelSpeeds, flexState: result.flexState! };
        }
        expect(result.shaftSpeed).toBeCloseTo(row[8]!, 8);
        expect(result.flex!.input!.drivenSpeed).toBeCloseTo(row[9]!, 8);
        result.wheelSpeeds.forEach((s, j) => expect(s).toBeCloseTo(row[10 + j]!, 8));
        for (const [index, name] of (['input', 'front', 'rear'] as const).entries()) {
          if (!mode && index > 0) continue;
          const k = 14 + 3 * index;
          expect(result.flexState![name]!.twist).toBeCloseTo(row[k]!, 10);
          expect(result.flexState![name]!.rate).toBeCloseTo(row[k + 1]!, 8);
          expect(result.flex![name]!.endTorque).toBeCloseTo(row[k + 2]!, 7);
        }
      }
    },
    30000
  );
}

for (const flexIntegration of ['implicit', 'sampled'] as const) {
  it(
    'balances the relative mode, damping and discrete energy under ' +
      flexIntegration +
      ' coupling',
    () => {
      const stand = { ...two, driveline: { ...single, flexIntegration } };
      const a = 0.24,
        b = 0.5 + 0.2 ** 2 * (0.6 + 1.2 * 2);
      const twist = 0.12,
        rate = -2,
        k = 1600,
        c = 5;
      const r = stepShaftDriveline(stand, { ...rest, flexState: { input: { twist, rate } } }, dt);
      const f = r.flex!.input!;
      const gain = c + dt * k;
      const torque =
        flexIntegration === 'implicit'
          ? (k * twist + gain * rate) / (1 + dt * gain * (1 / a + 1 / b))
          : k * twist + c * rate;
      expect(f.torque).toBeCloseTo(torque, 10);
      expect(f.drivingSpeed).toBeCloseTo(rate - (dt * torque) / a, 11);
      expect(f.drivenSpeed).toBeCloseTo((dt * torque) / b, 11);
      expect(a * f.drivingSpeed + b * f.drivenSpeed).toBeCloseTo(a * rate, 11);
      const rotorDefect = 0.5 * (a * (f.drivingSpeed - rate) ** 2 + b * f.drivenSpeed ** 2);
      const kinetic = 0.5 * (a * f.drivingSpeed ** 2 + b * f.drivenSpeed ** 2);
      expect(f.dampingLoss).toBeGreaterThan(0);
      expect(kinetic + f.energy + f.dampingLoss + f.integrationLoss + rotorDefect).toBeCloseTo(
        0.5 * (a * rate ** 2 + k * twist ** 2),
        10
      );
      const pulse = stepShaftDriveline(stand, { ...rest, inputTorque: 280 }, dt).flex!.input!;
      if (flexIntegration === 'sampled') {
        expect(pulse.torque).toBe(0);
        expect(pulse.endTorque).toBeCloseTo(7.7, 10);
        expect(pulse.integrationLoss).toBeLessThan(0);
      } else {
        expect(pulse.torque).toBeCloseTo(pulse.endTorque, 11);
        expect(pulse.torque).toBeGreaterThan(0);
        expect(pulse.integrationLoss).toBeGreaterThan(0);
      }
    }
  );
}

it('transmits twist through two serial sections and retains branch motion behind a locked center', () => {
  const rear = { ...axle, flex: drive.rear!.flex! };
  const t = stepShaftDriveline(
    { ...two, driveline: { ...single, rear } },
    {
      ...rest,
      flexState: { input: { twist: 0.1, rate: 0.25 }, rear: { twist: -0.15, rate: -0.5 } },
    },
    dt
  );
  expect(t.flex!.input!.drivenSpeed).toBe(t.flex!.rear!.drivingSpeed);
  expect(t.flex!.rear!.drivenSpeed).toBeCloseTo(t.rearConical!.shaftSpeed, 10);
  const command = { ...rest, roadTorques: [-100, 20, 80, 60], differentialLocks: { center: 1 } };
  const f = stepShaftDriveline(four, command, dt);
  expect(f.centerClutch!.status).toBe('locked');
  expect(f.flex!.front!.drivingSpeed).toBeCloseTo(f.flex!.rear!.drivingSpeed, 10);
  expect(f.flex!.front!.drivenSpeed).not.toBeCloseTo(f.flex!.rear!.drivenSpeed, 4);
  const split = stepShaftDriveline(
    four,
    { ...command, wheelSpeeds: f.wheelSpeeds, flexState: f.flexState! },
    dt
  );
  expect(split.flex!.front!.energy).toBeGreaterThan(f.flex!.front!.energy);
});

function car(s: LoadedScenario) {
  const c = s.controllers.get('road');
  if (c?.type !== 'wheeled') throw new Error('missing wheeled controller');
  return c.vehicle;
}
const driver = {
  throttle: 1,
  brake: 0,
  gear: 1,
  steering: 0.15,
  differentialLocks: { rear: 0.2, center: 0.7 },
};

it('preserves loaded wheel and transmission reactions across YAML and a Wasm restart', () => {
  const x = loadScenario(JSON.stringify(example), 'json');
  const a = loadScenario(serializeScenario(x.scenario, 'yaml'), 'yaml');
  const va = car(a);
  expect(getVehicleState(va).shaftDrive!.speeds).toEqual([
    220, 200, 100, 100, 100, 100, 100, 100, 20, 20,
  ]);
  const start = applyVehicle(a.world, va, driver, dt);
  step(a.world, dt);
  expect(start.shaftDrive!.flex!.front!.energy).toBeGreaterThan(0);
  let flexState: ShaftFlexState = start.shaftDrive!.flexState!;
  const b = restoreScenario(snapshotScenario(a));
  const wasm = createWasmStepper();
  for (let j = 0; j < 5; j++) {
    const wheelSpeeds = getVehicleState(va).wheelSpeeds;
    const command = { ...driver, brake: j > 2 ? 0.1 : 0 };
    const result = applyVehicle(a.world, va, command, dt);
    expect(applyVehicle(b.world, car(b), command, dt)).toEqual(result);
    const d = result.shaftDrive!;
    const cut = stepShaftDriveline(
      four,
      {
        wheelSpeeds,
        flexState,
        inputTorque: d.gearbox.torques[1]!,
        roadTorques: d.roadTorques.map((t, i) => t + result.wheels[i]!.brakeTorque!),
        differentialLocks: driver.differentialLocks,
      },
      dt
    );
    expect(cut.flex!.input!.torque).toBeCloseTo(d.flex!.input!.torque, 8);
    result.wheels.forEach((w, i) => expect(cut.driveTorques[i]).toBeCloseTo(w.driveTorque, 7));
    flexState = cut.flexState!;
    step(a.world, dt);
    wasm(b.world, dt);
  }
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
}, 30000);

it('includes all free rotor momenta and rejects invalid flex state without publishing trial loads', () => {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const chassis = addBody(world, { type: 'dynamic', mass: 1000, inertia: [150, 150, 150] });
  const v = createVehicle(world, chassis, options);
  setAngularVelocity(world, chassis, [0, 2, 0]);
  const initial = [0, 300, 0.28 * 220];
  for (let i = 0; i < 4; i++) {
    const t = applyVehicle(world, v, driver, dt);
    step(world, dt);
    const w = getAngularVelocity(world, chassis);
    for (let j = 0; j < 3; j++)
      expect(w[j]! * 150 + t.spinTransport!.angularMomentum[j]!).toBeCloseTo(initial[j]!, 9);
  }
  const checkpoint = getVehicleState(v);
  expect(() =>
    setVehicleState(v, { ...checkpoint, shaftDrive: { ...checkpoint.shaftDrive!, angles: [0, 0] } })
  ).toThrow();
  expect(getVehicleState(v)).toEqual(checkpoint);
  const angles = [...checkpoint.shaftDrive!.angles];
  angles[2] = Number.MAX_VALUE;
  setVehicleState(v, { ...checkpoint, shaftDrive: { ...checkpoint.shaftDrive!, angles } });
  const before = getVehicleState(v);
  expect(() => applyVehicle(world, v, driver, dt)).toThrow();
  expect(getVehicleState(v)).toEqual(before);
  const omega = getAngularVelocity(world, chassis);
  step(world, dt);
  getAngularVelocity(world, chassis).forEach((x, i) => expect(x).toBeCloseTo(omega[i]!, 10));
}, 30000);

it('rejects missing, extra, and nonphysical flexible sections', () => {
  for (const bad of [
    { ...inputFlex, drivenInertia: 0 },
    { ...inputFlex, stiffness: 0 },
    { ...inputFlex, damping: -1 },
  ])
    expect(() =>
      stepShaftDriveline({ ...two, driveline: { ...single, inputFlex: bad } }, rest, dt)
    ).toThrow();
  const state = { input: { twist: 0, rate: 0 } };
  expect(() => stepShaftDriveline(four, { ...rest, flexState: state }, dt)).toThrow();
  expect(() =>
    stepShaftDriveline(two, { ...rest, flexState: { ...state, front: state.input } }, dt)
  ).toThrow();
  expect(() =>
    stepShaftDriveline({ ...two, driveline: { rear: axle, flexIntegration: 'sampled' } }, rest, dt)
  ).toThrow();
  expect(() =>
    stepShaftDriveline({ ...two, driveline: { rear: axle } }, { ...rest, flexState: state }, dt)
  ).toThrow();
});
