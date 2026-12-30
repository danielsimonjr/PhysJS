import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import doc from '../../examples/vehicle-half-shafts.json' with { type: 'json' };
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
  type ShaftFlexState,
  type HalfShaftOptions,
  type VehicleOptions,
} from '../src/index';

const options = doc.controllers[0]!.options as unknown as VehicleOptions;
const drive = options.shaftDrive!.driveline!;
const source = readFileSync(new URL('./fixtures/chrono-half-shafts.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
const corners = ['frontLeft', 'frontRight', 'rearLeft', 'rearRight'] as const;
const sides = [
  drive.front!.halfShafts!.left!,
  drive.front!.halfShafts!.right!,
  drive.rear!.halfShafts!.left!,
  drive.rear!.halfShafts!.right!,
];
const rest = { inputTorque: 0, wheelSpeeds: [0, 0, 0, 0], roadTorques: [0, 0, 0, 0] };
const dt = 0.001;
function bench(mode: number): ShaftDrivelineStand {
  const part = (i: number): HalfShaftOptions => ({
    ...sides[i]!,
    brake: mode === 2 ? 'inboard' : 'wheel',
  });
  const axle = (index: number) => ({
    carrierInertia: 0.6,
    ratio: 0.2,
    lockingTorque: 100,
    ...(mode !== 0 && { shaftInertia: 0.5 }),
    halfShafts: { left: part(index), right: part(index + 1) },
  });
  return {
    frontDrive: mode ? 0.5 : 0,
    outputInertia: 0.5,
    wheelInertia: 1.2,
    driveline: {
      ...(mode !== 0 && { front: axle(0), centerLockingTorque: 100 }),
      rear: axle(2),
      flexIntegration: mode >= 2 ? 'sampled' : 'implicit',
    },
  };
}
function sample(mode: number, ms: number) {
  const row = source.find((r) => r[0] === mode && r[2] === ms)!;
  const before = source.find((r) => r[0] === mode && r[2] === ms - 1)!;
  const wheelSpeeds = before.slice(10, 14);
  const flexState: ShaftFlexState = Object.fromEntries(
    corners.flatMap((name, i) =>
      mode === 0 && i < 2 ? [] : [[name, { twist: before[14 + 5 * i]!, rate: before[15 + 5 * i]! }]]
    )
  );
  const result = stepShaftDriveline(
    bench(mode),
    {
      wheelSpeeds,
      flexState,
      inputTorque: row[3]!,
      roadTorques: row.slice(5, 9),
      ...(mode >= 2 && {
        brakeLimits: Array(4).fill(row[4]),
        differentialLocks: {
          front: +(ms > 16 && ms <= 37),
          rear: +(ms > 8 && ms <= 44),
          center: +(ms > 21 && ms <= 47),
        },
      }),
    },
    dt
  );
  return { result, before, row };
}
for (const [mode, label] of ['rear', '4WD', '4WD inboard brakes', '4WD wheel brakes'].entries()) {
  it(
    'matches asymmetric native HMMWV half-shafts with ' + label,
    () => {
      for (const ms of [2, 28, 45, 61, 65, 68, 89]) {
        const { result, before, row } = sample(mode, ms);
        expect(result.shaftSpeed).toBeCloseTo(row[9]!, 6);
        for (const [i, name] of corners.entries()) {
          const speed = result.wheelSpeeds[i]!,
            brake = result.brakeTorques?.[i] ?? 0;
          expect(speed).toBeCloseTo(row[10 + i]!, 7);
          expect((speed - before[10 + i]!) * 1200).toBeCloseTo(
            row[5 + i]! + result.driveTorques[i]! + brake,
            7
          );
          if (mode === 0 && i < 2) continue;
          const f = result.flex![name]!,
            state = result.flexState![name]!,
            k = 14 + 5 * i;
          const innerBrake = result.inboardBrakeTorques![i]!,
            sideGear = result.sideGearTorques![i]!;
          expect(f.endTorque).toBeCloseTo(row[k + 2]!, 5);
          expect(state.twist).toBeCloseTo(row[k]!, 8);
          expect(state.rate).toBeCloseTo(row[k + 1]!, 6);
          expect(result.driveTorques[i]).toBe(f.torque);
          expect(sideGear).toBeCloseTo(row[k + 3]!, 4);
          expect(brake + innerBrake).toBeCloseTo(row[k + 4]!, 4);
          const entering = before[10 + i]! + before[k + 1]!;
          expect(((f.drivingSpeed - entering) * sides[i]!.inboardInertia) / dt).toBeCloseTo(
            sideGear + innerBrake - f.torque,
            7
          );
          expect(brake * speed).toBeLessThan(1e-7);
          expect(innerBrake * f.drivingSpeed).toBeLessThan(1e-7);
        }
      }
    },
    30000
  );
}

it('separates the lock, inboard brake and wheel brake coordinates', () => {
  const locked = sample(2, 28).result;
  expect(locked.frontClutch!.status).toBe('locked');
  expect(locked.rearClutch!.status).toBe('locked');
  expect(locked.centerClutch!.status).toBe('locked');
  expect(locked.wheelSpeeds[0]).toBeLessThan(-2);
  expect(locked.flex!.frontLeft!.drivingSpeed).toBeGreaterThan(0.5);
  expect(locked.inboardBrakeTorques![0]).toBeCloseTo(-50, 9);
  expect(locked.brakeTorques![0]).toBe(0);
  const inner = sample(2, 65).result,
    outer = sample(3, 65).result;
  for (const [i, name] of corners.entries()) {
    expect(inner.flex![name]!.drivingSpeed).toBeCloseTo(0, 8);
    expect(outer.wheelSpeeds[i]).toBeCloseTo(0, 8);
  }
  expect(inner.wheelSpeeds[0]).toBeCloseTo(2.89792275, 7);
  expect(outer.flex!.rearRight!.drivingSpeed).toBeGreaterThan(2.9);
});

it('balances opposite twist and transfers no net torque through the carrier', () => {
  const half = { inboardInertia: 0.15, stiffness: 2500, damping: 4 };
  const rear = { carrierInertia: 0.6, ratio: 0.2, halfShafts: { left: half, right: half } };
  const stand = { ...bench(0), driveline: { rear } };
  const x = 0.04;
  const s = stepShaftDriveline(
    stand,
    {
      ...rest,
      flexState: { rearLeft: { twist: x, rate: 0 }, rearRight: { twist: -x, rate: 0 } },
    },
    dt
  );
  const torque = (2500 * x) / (1 + dt * (4 + 2500 * dt) * (1 / 0.15 + 1 / 1.2));
  expect(s.shaftSpeed).toBeCloseTo(0, 12);
  expect(s.driveTorques[2]).toBeCloseTo(torque, 10);
  expect(s.driveTorques[3]).toBeCloseTo(-torque, 10);
  expect(s.sideGearTorques![2]).toBeCloseTo(0, 10);
  const f = s.flex!.rearLeft!;
  const kinetic = 0.5 * (0.15 * f.drivingSpeed ** 2 + 1.2 * f.drivenSpeed ** 2);
  // The step began at rest, so the kinetic integration defect equals kinetic energy.
  expect(2 * kinetic + f.energy + f.dampingLoss + f.integrationLoss).toBeCloseTo(
    0.5 * 2500 * x * x,
    10
  );
});

it('allows one flexible side with wheel brakes on all remaining spindles', () => {
  const stand = {
    ...bench(0),
    driveline: { rear: { carrierInertia: 0.6, ratio: 0.2, halfShafts: { left: sides[0]! } } },
  };
  const s = stepShaftDriveline(
    stand,
    {
      ...rest,
      wheelSpeeds: [10, 10, 10, 10],
      brakeLimits: [30, 35, 40, 45],
    },
    dt
  );
  expect(s.brakeTorques).toEqual([-30, -35, 0, -45]);
  expect(s.inboardBrakeTorques).toEqual([0, 0, -40, 0]);
  expect(Object.keys(s.flex!)).toEqual(['rearLeft']);
  expect(s.sideGearTorques![3]).toBe(s.driveTorques[3]!);
  expect(s.sideGearTorques![2]).not.toBeCloseTo(s.driveTorques[2]!, 5);
});

function car(scene: LoadedScenario) {
  const c = scene.controllers.get('road');
  if (c?.type !== 'wheeled') throw new Error('missing wheel controller');
  return c.vehicle;
}
const command = {
  throttle: 0.6,
  brake: 0.16,
  gear: 1,
  steering: 0.18,
  differentialLocks: { front: 0.2, rear: 0.5, center: 0.8 },
};
it('couples all seven sections, inner and wheel brakes in a loaded JSON to YAML Wasm restart', () => {
  const first = loadScenario(JSON.stringify(doc), 'json');
  const a = loadScenario(serializeScenario(first.scenario, 'yaml'), 'yaml'),
    v = car(a),
    wasm = createWasmStepper();
  const stand = { ...bench(1), outputInertia: 0.24, driveline: drive };
  expect(getVehicleState(v).shaftDrive!.speeds).toHaveLength(14);
  const initial = applyVehicle(a.world, v, command, dt);
  expect(Object.keys(initial.shaftDrive!.flex!)).toHaveLength(7);
  step(a.world, dt);
  const b = restoreScenario(snapshotScenario(a));
  let flexState = initial.shaftDrive!.flexState!;
  for (let i = 0; i < 5; i++) {
    const wheelSpeeds = getVehicleState(v).wheelSpeeds;
    const t = applyVehicle(a.world, v, command, dt),
      d = t.shaftDrive!;
    expect(applyVehicle(b.world, car(b), command, dt)).toEqual(t);
    const benchResult = stepShaftDriveline(
      stand,
      {
        wheelSpeeds,
        flexState,
        roadTorques: d.roadTorques,
        inputTorque: d.gearbox.torques[1]!,
        brakeLimits: [172.8, 172.8, 115.2, 115.2],
        differentialLocks: command.differentialLocks,
      },
      dt
    );
    for (const [j, w] of t.wheels.entries()) {
      expect(w.driveTorque).toBeCloseTo(benchResult.driveTorques[j]!, 7);
      expect(w.angularSpeed).toBeCloseTo(benchResult.wheelSpeeds[j]!, 8);
      expect(d.inboardBrakeTorques![j]).toBeCloseTo(j < 2 ? -172.8 : 0, 9);
      expect(w.brakeTorque).toBeCloseTo(j < 2 ? 0 : -115.2, 9);
    }
    flexState = benchResult.flexState!;
    step(a.world, dt);
    wasm(b.world, dt);
  }
  expect(snapshotScenario(a)).toEqual(snapshotScenario(b));
}, 30000);

it('transports both inboard and wheel momenta across a steered turn with braking', () => {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const chassis = addBody(world, {
    type: 'dynamic',
    mass: 1000,
    inertia: [150, 150, 150],
    linearVelocity: [0, 0, 6.4],
  });
  const v = createVehicle(world, chassis, options);
  setAngularVelocity(world, chassis, [0, 2, 0]);
  const transverse = 20 * (4 * 1.2 + 2 * 0.6 + 0.13 + 0.17 + 0.19 + 0.15);
  const longitudinal = 0.28 * 220 + 0.16 * 200 + 100 * (0.24 + 0.5 + 0.5 + 0.5 + 0.18 + 0.16);
  const initial = [transverse, 300, longitudinal];
  for (let j = 0; j < 5; j++) {
    const t = applyVehicle(world, v, command, dt);
    step(world, dt);
    const velocity = getAngularVelocity(world, chassis);
    for (let i = 0; i < 3; i++)
      expect(150 * velocity[i]! + t.spinTransport!.angularMomentum[i]!).toBeCloseTo(initial[i]!, 8);
  }
}, 30000);

it('rejects invalid half-shafts and brake loads and rolls back nonfinite strain', () => {
  const stand = bench(1);
  const rear = stand.driveline.rear!;
  for (const half of [
    { ...sides[0]!, inboardInertia: 0 },
    { ...sides[0]!, stiffness: 0 },
    { ...sides[0]!, damping: -1 },
  ]) {
    const invalid = {
      ...stand,
      driveline: { ...stand.driveline, rear: { ...rear, halfShafts: { left: half } } },
    };
    expect(() => stepShaftDriveline(invalid, rest, dt)).toThrow();
  }
  expect(() =>
    stepShaftDriveline(
      { ...stand, driveline: { ...stand.driveline, rear: { ...rear, halfShafts: {} } } },
      rest,
      dt
    )
  ).toThrow();
  expect(() => stepShaftDriveline(stand, { ...rest, brakeLimits: [1, 2, -1, 0] }, dt)).toThrow();
  expect(() => stepShaftDriveline(stand, { ...rest, flexState: {} }, dt)).toThrow();
  const scene = loadScenario(JSON.stringify(doc), 'json'),
    v = car(scene);
  const state = getVehicleState(v),
    angles = [...state.shaftDrive!.angles];
  angles[12] = Number.MAX_VALUE;
  setVehicleState(v, { ...state, shaftDrive: { ...state.shaftDrive!, angles } });
  const before = snapshotScenario(scene);
  expect(() => applyVehicle(scene.world, v, command, dt)).toThrow();
  expect(snapshotScenario(scene)).toEqual(before);
});
