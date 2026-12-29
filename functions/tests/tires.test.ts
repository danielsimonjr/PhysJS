import { describe, it, expect } from 'bun:test';
import fiala from '../../examples/vehicle-fiala.json' with { type: 'json' };
import pacejka from '../../examples/vehicle-pacejka.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyVehicle,
  checksum,
  createVehicle,
  createWorld,
  evaluateTire,
  getAngularVelocity,
  getLinearVelocity,
  getVehicleState,
  restore,
  setVehicleState,
  snapshot,
  step,
  type VehicleOptions,
  type VehicleInput,
  type TireModel,
} from '../src/index';

const brush = {
  model: 'fiala',
  longitudinalStiffness: 80000,
  lateralStiffness: 60000,
  width: 0.2,
} as const;
const patch = {
  normalLoad: 4000,
  friction: 1,
  radius: 0.5,
  longitudinalSpeed: 10,
  lateralSpeed: 0,
  angularSpeed: 20,
};
const drive = { throttle: 1, gear: 1, steering: 0, brake: 0 };
const coast = { throttle: 0, gear: 0, steering: 0, brake: 0 };
const dt = 1 / 120;

describe('steady-state tire curves', () => {
  it('matches the linear and sliding Fiala branches and aligning moment', () => {
    expect(evaluateTire(brush, { ...patch, angularSpeed: 20.2 }).longitudinalForce).toBeCloseTo(
      800,
      8
    );
    const sliding = evaluateTire(brush, { ...patch, angularSpeed: 22 });
    expect(sliding.slipRatio).toBeCloseTo(0.1, 12);
    expect(sliding.longitudinalForce).toBeCloseTo(3500, 9);
    const turn = evaluateTire(brush, { ...patch, lateralSpeed: 0.5 });
    expect(turn.slipAngle).toBeCloseTo(Math.atan(0.05), 12);
    expect(turn.lateralForce).toBeCloseTo(-4000 * (1 - 0.75 ** 3), 9);
    expect(turn.aligningMoment).toBeCloseTo(4000 * 0.2 * 0.25 * 0.75 ** 3, 9);
    const full = evaluateTire(brush, { ...patch, lateralSpeed: 5 });
    expect(full.lateralForce).toBeCloseTo(-4000, 9);
    expect(full.aligningMoment).toBeCloseTo(0, 9);
  });
  it('matches a Magic Formula curve with C=1 and E=0', () => {
    const magic = {
      model: 'pacejka',
      longitudinalStiffness: 80000,
      lateralStiffness: 60000,
      longitudinalShape: 1,
      longitudinalCurvature: 0,
    } as const;
    const result = evaluateTire(magic, { ...patch, angularSpeed: 22 });
    expect(result.longitudinalForce).toBeCloseTo((4000 * 2) / Math.sqrt(5), 9);
  });
  it('keeps forces inside one combined limit, opposes slip and handles reverse and standstill', () => {
    for (const tire of [brush, pacejka.tire as TireModel]) {
      for (const vx of [-10, 0, 10])
        for (const vy of [-5, 0, 5])
          for (const spin of [-50, 0, 50]) {
            const result = evaluateTire(tire, {
              ...patch,
              longitudinalSpeed: vx,
              lateralSpeed: vy,
              angularSpeed: spin,
            });
            const { longitudinalForce: fx, lateralForce: fy } = result;
            expect(Math.hypot(fx, fy)).toBeLessThanOrEqual(4000.000001);
            expect(fx * (vx - 0.5 * spin) + fy * vy).toBeLessThanOrEqual(0);
          }
      const unloaded = evaluateTire(tire, {
        ...patch,
        angularSpeed: 0,
        lateralSpeed: 5,
        normalLoad: 0,
      });
      expect(unloaded.utilization).toBe(0);
      expect(unloaded.longitudinalForce).toBe(0);
      expect(unloaded.lateralForce).toBe(0);
    }
  });
  it('rejects malformed model parameters and nonphysical inputs', () => {
    expect(() => evaluateTire({ ...brush, slipSpeed: 0 }, patch)).toThrow();
    expect(() => evaluateTire({ ...brush, slidingFraction: 2 }, patch)).toThrow();
    expect(() => evaluateTire(brush, { ...patch, normalLoad: -2 })).toThrow();
    expect(() => evaluateTire({ ...brush, model: 'pacejka' }, patch)).toThrow();
    expect(() =>
      evaluateTire({ ...pacejka.tire, model: 'pacejka', longitudinalShape: 2.1 }, patch)
    ).toThrow();
  });
});

function vehicleRig(
  options: VehicleOptions = fiala as VehicleOptions,
  height = 0.62,
  speed = 0,
  road: 'static' | 'dynamic' = 'static'
) {
  const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
  const ground = addBody(world, {
    type: road,
    position: [0, -1, 0],
    mass: 6000,
    inertia: [5000, 5000, 5000],
  });
  addCollider(world, ground, {
    density: 1,
    shape: { type: 'box', halfExtents: [100, 1, 100] },
    contributesMass: false,
  });
  const car = addBody(world, {
    type: 'dynamic',
    position: [0, height, 0],
    linearVelocity: [0, 0, speed],
    mass: 1200,
    inertia: [800, 1500, 600],
  });
  const vehicle = createVehicle(world, car, options);
  function tick(input: VehicleInput) {
    const report = applyVehicle(world, vehicle, input, dt);
    step(world, dt);
    return report;
  }
  return { world, car, ground, vehicle, tick };
}

describe('inertial vehicle', () => {
  it('integrates free wheel spin with reflected shaft inertia and brakes to a lock', () => {
    const { world, car, vehicle, tick } = vehicleRig(
      { ...fiala, frontDrive: 0 } as VehicleOptions,
      5
    );
    const { wheels, ratio, engineTorque } = tick(drive);
    const rear = wheels[2]!;
    const inertia = fiala.wheelInertia + 0.5 * fiala.drivetrainInertia * ratio ** 2;
    const expected = (dt * engineTorque * ratio * fiala.efficiency * 0.5) / inertia;
    expect(wheels[0]!.angularSpeed).toBe(0);
    expect(rear.contact).toBeUndefined();
    expect(rear.angularSpeed).toBeCloseTo(expected, 10);
    expect(rear.angle).toBeCloseTo(expected * dt, 10);
    expect(getLinearVelocity(world, car)[2]).toBe(0);
    expect(getAngularVelocity(world, car)[0]).toBeCloseTo(
      (-2 * fiala.wheelInertia * expected) / 800,
      10
    );
    tick({ ...coast, brake: 1 });
    expect(getVehicleState(vehicle).wheelSpeeds).toEqual([0, 0, 0, 0]);
    tick({ ...drive, gear: -1 });
    expect(getVehicleState(vehicle).wheelSpeeds[2]).toBeLessThan(0);
  });
  it('gets engine speed from the driven wheels and handles neutral coasting and power cutoff', () => {
    const { vehicle, tick } = vehicleRig({ ...fiala, frontDrive: 0 } as VehicleOptions, 5);
    setVehicleState(vehicle, { wheelSpeeds: [0, 0, 80, 120], wheelAngles: [0, 0, 0, 0] });
    const report = tick(drive);
    expect(report.rpm).toBeCloseTo((100 * report.ratio * 30) / Math.PI, 9);
    expect(report.engineTorque).toBe(0);
    expect(tick(coast).rpm).toBe(800);
    expect(getVehicleState(vehicle).wheelSpeeds[2]).toBeCloseTo(80, 9);
  });
  for (const data of [fiala, pacejka])
    it('launches, turns and brakes using ' + data.tire.model, () => {
      const { world, car, tick } = vehicleRig(data as VehicleOptions);
      const first = tick(drive);
      for (const wheel of first.wheels) {
        expect(wheel.contact!.normalLoad).toBeCloseTo(3000, 8);
        expect(wheel.tire!.slipRatio).toBeGreaterThan(0);
        expect(wheel.tire!.longitudinalForce).toBeGreaterThan(0);
        expect(wheel.tire!.longitudinalForce).toBeLessThan(wheel.driveTorque / data.radius);
      }
      for (let i = 0; i < 100; i++) tick(drive);
      const before = getLinearVelocity(world, car)[2]!;
      expect(before).toBeGreaterThan(1.5);
      const turn = tick({ ...drive, steering: 0.6 });
      expect(turn.wheels[0]!.tire!.lateralForce).toBeGreaterThan(0);
      expect(getAngularVelocity(world, car)[1]).toBeGreaterThan(0);
      for (let i = 0; i < 80; i++) tick({ ...coast, brake: 1 });
      const after = getLinearVelocity(world, car)[2]!;
      expect(after).toBeLessThan(0.1);
      expect(after).toBeGreaterThan(-0.1);
    });
  it('initializes spin at rolling speed and loses energy to rolling resistance', () => {
    const { world, car, vehicle, tick } = vehicleRig(fiala as VehicleOptions, 0.62, 10);
    expect(getVehicleState(vehicle).wheelSpeeds[0]).toBeCloseTo(10 / fiala.radius, 10);
    const first = tick(coast);
    expect(first.wheels[0]!.rollingTorque).toBeCloseTo(-0.012 * 3000 * 0.32, 9);
    for (let i = 0; i < 40; i++) tick(coast);
    expect(getLinearVelocity(world, car)[2]).toBeLessThan(10);
  });
  it('returns opposite patch forces to a dynamic road and restores spin for repeatable replay', () => {
    const { world, car, ground, vehicle, tick } = vehicleRig(
      fiala as VehicleOptions,
      0.62,
      0,
      'dynamic'
    );
    const initial = snapshot(world),
      spin = getVehicleState(vehicle);
    tick(drive);
    const carMomentum = 1200 * getLinearVelocity(world, car)[2]!;
    expect(carMomentum).toBeGreaterThan(0);
    expect(carMomentum + 6000 * getLinearVelocity(world, ground)[2]!).toBeCloseTo(0, 10);
    const after = checksum(world),
      state = getVehicleState(vehicle);
    restore(world, initial);
    setVehicleState(vehicle, spin);
    tick(drive);
    expect(checksum(world)).toBe(after);
    expect(getVehicleState(vehicle)).toEqual(state);
  });
  it('resolves left and right grip independently and includes conveyor velocity', () => {
    const world = createWorld({ dims: 3 });
    for (const side of [-1, 1]) {
      const road = addBody(world, { type: 'static', position: [side * 2, -1, 0] });
      addCollider(world, road, {
        shape: { type: 'box', halfExtents: [2, 1, 10] },
        density: 1,
        friction: side < 0 ? 0 : 1,
        surfaceVelocity: [0, 0, 1],
      });
    }
    const car = addBody(world, {
      type: 'dynamic',
      position: [0, 0.62, 0],
      mass: 1200,
      inertia: [800, 1500, 600],
    });
    const vehicle = createVehicle(world, car, {
      ...fiala,
      frictionRule: 'multiply',
    } as VehicleOptions);
    const { wheels } = applyVehicle(world, vehicle, coast, dt);
    expect(wheels[0]!.tire!.longitudinalForce).toBe(0);
    expect(wheels[1]!.tire!.longitudinalForce).toBeGreaterThan(0);
    expect(wheels[1]!.angularSpeed).toBeLessThan(wheels[0]!.angularSpeed!);
    step(world, dt);
    expect(getLinearVelocity(world, car)[2]).toBeGreaterThan(0);
  });
  it('converges as the launch timestep is refined', () => {
    function launch(count: number) {
      const { world, car, vehicle } = vehicleRig();
      const stepSize = 0.5 / count;
      for (let i = 0; i < count; i++) {
        applyVehicle(world, vehicle, drive, stepSize);
        step(world, stepSize);
      }
      return getLinearVelocity(world, car)[2]!;
    }
    const coarse = launch(30),
      medium = launch(60),
      fine = launch(120);
    expect(Math.abs(fine - medium)).toBeLessThan(Math.abs(fine - coarse));
    expect(Math.abs(fine - medium) / fine).toBeLessThan(0.01);
  });
  it('rejects invalid wheel and driveline inputs before changing state', () => {
    const { world, car, vehicle } = vehicleRig();
    const options = fiala as VehicleOptions;
    const state = getVehicleState(vehicle);
    expect(() => createVehicle(world, car, { ...options, wheelInertia: 0 })).toThrow();
    expect(() => createVehicle(world, car, { ...options, drivetrainInertia: -1 })).toThrow();
    expect(() =>
      setVehicleState(vehicle, { wheelSpeeds: [2, 2, 2, 2], wheelAngles: [1, 2, NaN, 3] })
    ).toThrow();
    expect(getVehicleState(vehicle)).toEqual(state);
  });
});
