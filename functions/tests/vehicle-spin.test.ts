import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import doc from '../../examples/vehicle-turn.json' with { type: 'json' };
import mixed from '../../examples/vehicle-mixed.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyVehicle,
  createVehicle,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  getRotation,
  getVehicleState,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setAngularVelocity,
  setVehicleState,
  snapshotScenario,
  step,
  type LoadedScenario,
  type VehicleOptions,
} from '../src/index';

const o = doc.controllers[0]!.options as unknown as VehicleOptions;
const bare = { ...o, drivetrainInertia: 0 };
Reflect.deleteProperty(bare, 'shaftDrive');
const neutral = { gear: 0, throttle: 0, brake: 0, steering: 0 };
const dt = 0.001,
  wasm = createWasmStepper();
const samples = (name: string) =>
  readFileSync(new URL('./fixtures/chrono-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((l) => l.split(',').map(Number));
const rotors = samples('spin-rotors'),
  turn = samples('vehicle-turn');
const distance = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((x, i) => x - b[i]!));
const add = (a: readonly number[], b: readonly number[]) => a.map((x, i) => x + b[i]!);
const scale = (a: readonly number[], s: number) => a.map((x) => x * s);
function car(scene: LoadedScenario, id = 'road') {
  const c = scene.controllers.get(id);
  if (c?.type !== 'wheeled') throw new Error('expected a car');
  return c.vehicle;
}
function rig(options: VehicleOptions = bare) {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const chassis = addBody(world, {
    type: 'dynamic',
    mass: 1000,
    inertia: [150, 150, 150],
    angularVelocity: [0, 2, 0],
  });
  return { world, chassis, vehicle: createVehicle(world, chassis, options) };
}

for (const spin of [48, -48])
  it(
    'converges to free precession with four Chrono rotors at ' + spin + ' rad/s',
    () => {
      let previous = Infinity,
        physical = Infinity;
      for (const hz of [200, 400]) {
        const { world, chassis, vehicle } = rig();
        setVehicleState(vehicle, { ...getVehicleState(vehicle), wheelSpeeds: Array(4).fill(spin) });
        const initial = [4 * 1.2 * spin, 300, 0];
        for (let i = 1; i <= hz / 4; i++) {
          const t = applyVehicle(world, vehicle, neutral, 1 / hz);
          step(world, 1 / hz);
          const w = getAngularVelocity(world, chassis);
          const staged = add(scale(w, 150), t.spinTransport!.angularMomentum);
          expect(distance(staged, initial)).toBeLessThan(2e-10);
          if (i === 1) expect(Math.sign(w[2]!)).toBe(Math.sign(spin));
          if (i !== 1 && i !== hz / 4) continue;
          const sample = rotors.find((r) => r[0] === hz && r[1] === spin && r[2] === i)!;
          expect(sample[9]).toBeCloseTo(spin, 8);
          expect(distance(w, sample.slice(3, 6))).toBeLessThan(27 / hz);
          if (i === 1) continue;
          // For a spherical effective casing, a precesses about fixed total
          // momentum H. omega = H/I - (spin momentum/I) a.
          const k = (4 * 1.2 * spin) / 150,
            g = Math.hypot(2, k),
            theta = 0.25 * g;
          const axis = [
            (k * k + 4 * Math.cos(theta)) / (g * g),
            (2 * k * (1 - Math.cos(theta))) / (g * g),
            (-2 * Math.sin(theta)) / g,
          ];
          const exact = add([k, 2, 0], scale(axis, -k));
          const error = distance(w, exact);
          expect(error).toBeLessThan(0.6 / hz);
          expect(error).toBeLessThan(0.53 * previous);
          previous = error;
          const q = getRotation(world, chassis);
          const measured = [
            1 - 2 * (q[2]! ** 2 + q[3]! ** 2),
            2 * (q[1]! * q[2]! + q[0]! * q[3]!),
            2 * (q[1]! * q[3]! - q[0]! * q[2]!),
          ];
          const residual = distance(add(scale(w, 150), scale(measured, 4 * 1.2 * spin)), initial);
          expect(residual).toBeLessThan(0.27 * physical);
          expect(residual).toBeLessThan(720 / hz ** 2);
          expect(Math.abs(75 * (Math.hypot(...w) ** 2 - 4))).toBeLessThan(180 / hz);
          physical = residual;
        }
      }
    },
    30000
  );

it('uses steering prediction for the bearing impulse and corrects it when the next sample changes', () => {
  const { world, chassis, vehicle } = rig();
  setAngularVelocity(world, chassis, [0, 0, 0]);
  setVehicleState(vehicle, { ...getVehicleState(vehicle), wheelSpeeds: [20, 0, 0, 0] });
  const first = applyVehicle(world, vehicle, { ...neutral, nextSteering: 0.4 }, dt);
  expect(first.wheels[0]!.steering).toBe(0);
  const angle = Math.atan2(Math.tan(0.2), 1 + (0.8 * Math.tan(0.2)) / 2.6);
  const torque = first.spinTransport!.wheels[0]!.transportTorque;
  expect(torque[0]).toBeCloseTo((24 * (1 - Math.cos(angle))) / dt, 9);
  expect(torque[2]).toBeCloseTo((24 * Math.sin(angle)) / dt, 9);
  // The command was cancelled before any pose change. The correction
  // must undo the forecast, including its x component, with no drift.
  const second = applyVehicle(world, vehicle, neutral, dt);
  expect(
    distance(
      add(first.spinTransport!.transportTorque, second.spinTransport!.transportTorque),
      [0, 0, 0]
    )
  ).toBeLessThan(1e-10);
  step(world, dt);
  expect(Math.hypot(...getAngularVelocity(world, chassis))).toBeLessThan(1e-12);
});

it('balances the whole shaft network, steered wheels and moving road in all three directions', () => {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const road = addBody(world, {
    type: 'dynamic',
    mass: 2400,
    inertia: [1800, 1800, 1800],
    position: [0, -0.5, 0],
  });
  addCollider(world, road, {
    shape: { type: 'box', halfExtents: [10, 0.5, 10] },
    density: 1,
    contributesMass: false,
    friction: 0.75,
  });
  const chassis = addBody(world, {
    type: 'dynamic',
    mass: 1200,
    inertia: [1100, 1100, 1100],
    position: [0, 0.62, 0],
    linearVelocity: [0, 0, 6.4],
    angularVelocity: [0.05, 0.4, -0.1],
  });
  const v = createVehicle(world, chassis, o);
  const body = (id: typeof chassis, mass: number, j: number) => {
    const p = getPosition(world, id),
      u = getLinearVelocity(world, id);
    const orbital = [
      p[1]! * u[2]! - p[2]! * u[1]!,
      p[2]! * u[0]! - p[0]! * u[2]!,
      p[0]! * u[1]! - p[1]! * u[0]!,
    ];
    return add(scale(orbital, mass), scale(getAngularVelocity(world, id), j));
  };
  const rigid = () => add(body(chassis, 1200, 1100), body(road, 2400, 1800));
  const state = getVehicleState(v);
  const stored =
    state.wheelSpeeds.reduce((sum, x) => sum + 1.2 * x, 0) +
    state.shaftDrive!.speeds.reduce((sum, x, i) => sum + x * v.shaftDrive!.inertias[i]!, 0);
  const initial = add(rigid(), [stored, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const t = applyVehicle(
      world,
      v,
      { gear: 1, brake: 0.02, throttle: 0.6, steering: 0.01 * i, nextSteering: 0.01 * (i + 1) },
      dt
    );
    expect(Math.abs(t.spinTransport!.drive.transportTorque[2]!)).toBeGreaterThan(5);
    step(world, dt);
    expect(distance(initial, add(rigid(), t.spinTransport!.angularMomentum))).toBeLessThan(1e-8);
  }
});

it('follows the turning Chrono car, preserving angular history across YAML and a Wasm restart', () => {
  const raw = loadScenario(JSON.stringify(doc), 'json');
  const scene = loadScenario(serializeScenario(raw.scenario, 'yaml'), 'yaml');
  const steer = (i: number) => 0.23 * Math.sin((2 * Math.PI * i * dt) / 0.9);
  const advance = (s: LoadedScenario, i: number, method: typeof step) => {
    const v = car(s);
    const t = applyVehicle(
      s.world,
      v,
      { gear: 'auto', steering: steer(i), nextSteering: steer(i + 1), brake: 0, throttle: 1 },
      dt
    );
    method(s.world, dt);
    const row = turn.find((r) => r[2] === i + 1);
    if (row) {
      expect(distance(getPosition(s.world, v.chassis), row.slice(5, 8))).toBeLessThan(1e-5);
      expect(distance(getAngularVelocity(s.world, v.chassis), row.slice(11, 14))).toBeLessThan(
        5e-5
      );
      expect(distance(t.spinTransport!.transportTorque, row.slice(17, 20))).toBeLessThan(0.7);
      expect(
        distance(
          t.wheels.map((w) => w.contact!.normalLoad),
          row.slice(28, 32)
        )
      ).toBeLessThan(0.5);
    }
    return t;
  };
  for (let i = 0; i < 54; i++) advance(scene, i, step);
  const b = restoreScenario(snapshotScenario(scene));
  for (let i = 54; i < 80; i++) expect(advance(b, i, wasm)).toEqual(advance(scene, i, step));
  expect(snapshotScenario(scene)).toEqual(snapshotScenario(b));
}, 30000);

it('uses measured rack carrier and flywheel rotation with pitch and camber on mixed ground', () => {
  const scene = structuredClone(mixed);
  Object.assign(scene.controllers[0]!.options, { spinTransport: true });
  const s = loadScenario(JSON.stringify(scene), 'json'),
    v = car(s, 'controller');
  const soil = s.soils.get('bed')!.soil;
  const front = v.struts![0]!.body;
  setAngularVelocity(s.world, front, [0, 1, 0]);
  setAngularVelocity(s.world, v.chassis, [0, 0, -0.2]);
  const input = { gear: 'auto' as const, steering: 0.1, throttle: 0.5, brake: 0 };
  const saved = snapshotScenario(s);
  expect(() => applyVehicle(s.world, v, { ...input, nextSteering: 0.2 }, dt, soil)).toThrow();
  expect(snapshotScenario(s)).toEqual(saved);
  const a = applyVehicle(s.world, v, input, dt, soil);
  const spin = a.spinTransport!;
  expect(spin.wheels[0]!.axis[1]).toBeCloseTo(Math.sin(-0.05), 10);
  expect(Math.abs(spin.wheels[0]!.transportTorque[2]!)).toBeGreaterThan(0.1);
  expect(spin.wheels[1]!.predictedAxis).toEqual(spin.wheels[1]!.axis);
  expect(spin.drive.transportTorque[1]!).toBeGreaterThan(0);
  expect(soil.time).toBe(dt);
});

it('validates steering and all unit vectors atomically and keeps old assets unchanged', () => {
  const { vehicle } = rig();
  const saved = getVehicleState(vehicle),
    axes = saved.spinAxes!;
  expect(axes).toHaveLength(15);
  for (const value of [
    [],
    axes.slice(3),
    [0, 0, 0, ...axes.slice(3)],
    [...axes.slice(0, 14), Infinity],
  ]) {
    expect(() =>
      setVehicleState(vehicle, { ...saved, spinAxes: value, wheelSpeeds: [1, 2, 3, 4] })
    ).toThrow();
    expect(getVehicleState(vehicle)).toEqual(saved);
  }
  for (const opts of [{ spinTransport: 1 }, { drivetrainInertia: 2 }, { tire: undefined }])
    expect(() => rig({ ...bare, ...opts } as VehicleOptions)).toThrow();
  const legacy = rig({ ...bare, spinTransport: false });
  expect(getVehicleState(legacy.vehicle)).not.toHaveProperty('spinAxes');
  expect(() =>
    applyVehicle(legacy.world, legacy.vehicle, { ...neutral, nextSteering: 0 }, dt)
  ).toThrow();
  const enabled = rig();
  expect(() =>
    applyVehicle(enabled.world, enabled.vehicle, { ...neutral, nextSteering: -2 }, dt)
  ).toThrow();
  expect(getVehicleState(enabled.vehicle)).toEqual(saved);
});
