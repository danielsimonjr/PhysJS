import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import document from '../../examples/vehicle-cardan.json' with { type: 'json' };
import {
  applyVehicle,
  bodyCount,
  checksum,
  createWasmStepper,
  detachVehicleSuspension,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  getRotation,
  getVehicleSteeringState,
  getUniversalJointState,
  isBodyEnabled,
  loadScenario,
  removeJoint,
  restoreScenario,
  serializeScenario,
  setVehicleEnabled,
  setVehicleSteering,
  snapshotScenario,
  step,
  type LoadedScenario,
} from '../src/index';

const data = readFileSync(new URL('./fixtures/chrono-cardan.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n');
const fields = data.shift()!.split(',');
const rows = data.map((line) => line.split(',').map(Number));
const cardan = (doc: typeof document) =>
  doc.controllers[0]!.options.suspension.steering.column.cardan;
function scene(mode: number) {
  const doc = structuredClone(document);
  if (mode === 0) Reflect.deleteProperty(cardan(doc), 'intermediate');
  else if (mode === 1) cardan(doc).intermediate.phaseOffset = 0;
  return loadScenario(JSON.stringify(doc), 'json');
}
function car(s: LoadedScenario) {
  const c = s.controllers.get('controller');
  if (c?.type !== 'wheeled') throw Error('expected a vehicle');
  return c.vehicle;
}
const dt = 0.001;
const geometry = cardan(document);
const map = (a: number) => Math.atan2(Math.cos(geometry.bend) * Math.sin(a), Math.cos(a));
const flatten = (angle: number, p: number) => map(angle + p) - map(p);
const ratio = (angle: number) =>
  Math.cos(geometry.bend) / (1 - (Math.sin(geometry.bend) * Math.sin(angle)) ** 2);

it('checks every native phase against the Cardan law and the exact driver command', () => {
  expect(rows).toHaveLength(78);
  for (const r of rows) {
    const [mode, , tick] = r;
    const p = geometry.phase,
      offset = mode === 2 ? geometry.intermediate.phaseOffset : 0;
    const middle = r[20]!,
      w = r[21]!;
    expect(r[17]!).toBeCloseTo(flatten(middle, p), 11);
    expect(Math.abs(r[18]! - w * ratio(middle + p))).toBeLessThan(0.021);
    if (mode) {
      expect(r[13]!).toBeCloseTo(flatten(middle, p + offset), 11);
      expect(Math.abs(r[19]! - w * ratio(middle + p + offset))).toBeLessThan(0.021);
    }
    const target = tick! <= 150 ? 0.65 : tick! <= 350 ? -0.4 : 0;
    expect(r[14]!).toBeCloseTo(
      Math.max(-12, Math.min(12, 28 * (target - r[13]!) - 1.1 * r[19]!)),
      10
    );
  }
});

// The external measurement covers all 500 steps. Run the first 100 steps
// here for each geometry, comparing motion, speed, torque and axle feedback.
for (const mode of [0, 1, 2]) {
  it(
    'steers the moving vehicle against Chrono with ' +
      ['one cross', 'matched yokes', 'a phase offset'][mode],
    () => {
      const loaded = scene(mode);
      const { world } = loaded;
      const v = car(loaded);
      const advance = mode === 2 ? createWasmStepper() : step;
      const expected = rows.filter((r) => r[0] === mode && r[2]! <= 100);
      expect(expected).toHaveLength(6);
      const target = (0.65 * 0.02) / Math.abs(v.rack!.travel);
      for (let i = 1; i <= 100; i++) {
        applyVehicle(world, v, { gear: 1, throttle: 0.75, brake: 0, steering: target }, dt);
        advance(world, dt);
        if (i !== expected[0]![2]) continue;
        const read = getVehicleSteeringState(world, v),
          c = read.column!,
          d = c.cardan!;
        const sample = expected.shift()!;
        expect(c.twist).toBeCloseTo(d.angle - read.pinionAngle, 5);
        expect(d.error).toBeLessThan(0.00015);
        expect(d.drift).toBeLessThan(0.00001);
        expect(d.angle).toBeCloseTo(flatten(d.intermediateAngle ?? c.angle, geometry.phase), 3);
        const q = getRotation(world, v.chassis);
        const yaw = Math.atan2(
          2 * (q[1]! * q[3]! + q[0]! * q[2]!),
          1 - 2 * (q[1]! ** 2 + q[2]! ** 2)
        );
        const actual = [
          ...getPosition(world, v.chassis),
          ...getLinearVelocity(world, v.chassis),
          yaw,
          getAngularVelocity(world, v.chassis)[1]!,
          read.position,
          read.pinionAngle,
          c.angle,
          c.driverTorque,
          c.barTorque,
          c.assistTorque,
          d.angle,
          d.speed,
          c.speed,
          d.intermediateAngle ?? c.angle,
          d.intermediateSpeed ?? c.speed,
          read.left.angle,
          read.right.angle,
        ];
        const limits = [
          0.0001, 0.00001, 0.00001, 0.001, 0.0001, 0.0002, 0.0001, 0.001, 0.00002, 0.001, 0.001,
          0.05, 0.05, 0.05, 0.001, 0.04, 0.04, 0.001, 0.04, 0.0002, 0.0002,
        ];
        expect(actual).toHaveLength(limits.length);
        for (const [j, a] of actual.entries())
          expect(Math.abs(a - sample[j + 3]!), fields[j + 3] + ' step ' + i).toBeLessThan(
            limits[j]!
          );
        if (i === 100) {
          const delta = Math.abs(d.angle - c.angle);
          if (mode === 1) expect(delta).toBeLessThan(0.0001);
          else expect(delta).toBeGreaterThan(0.01);
          expect(Math.abs(c.assistTorque)).toBeGreaterThan(0.1);
        }
      }
      expect(expected).toHaveLength(0);
    },
    180000
  );
}

it('reflects torque through the inclined journals and shaft inertia in the same interval', () => {
  const s = scene(0),
    v = car(s);
  setVehicleSteering(s.world, v, 0.7);
  step(s.world, dt);
  const c = getVehicleSteeringState(s.world, v).column!,
    d = c.cardan!;
  const gain = ratio(geometry.phase);
  expect(c.driverTorque).toBeCloseTo(12, 5);
  expect(d.outputTorque).toBeGreaterThan(0);
  expect(d.handwheelTorque).toBeCloseTo(-gain * d.outputTorque, 4);
  expect(d.speed).toBeCloseTo(gain * c.speed, 4);
  expect(d.handwheelTorque * c.speed + d.outputTorque * d.speed).toBeCloseTo(0, 4);
  expect(c.energy).toBeCloseTo(50 * c.twist ** 2, 12);
  expect(c.dampingPower).toBeCloseTo(0.6 * c.twistSpeed ** 2, 12);
}, 60000);

it('retains both shafts and the last drive reactions through YAML, checkpoint, disable and detach', () => {
  const start = scene(2);
  const original = loadScenario(serializeScenario(start.scenario, 'yaml'), 'yaml');
  function run(s: LoadedScenario) {
    const v = car(s);
    setVehicleSteering(s.world, v, -0.25);
    step(s.world, dt);
    return [checksum(s.world), getVehicleSteeringState(s.world, v)];
  }
  run(original);
  const copy = restoreScenario(snapshotScenario(original));
  expect(run(copy)).toEqual(run(original));
  const v = car(original),
    c = v.rack!.column!.cardan!;
  for (const enabled of [false, true]) {
    setVehicleEnabled(original.world, v, enabled);
    for (const b of [c.output, c.intermediate!.shaft])
      expect(isBodyEnabled(original.world, b)).toBe(enabled);
  }
  detachVehicleSuspension(original.world, v);
  expect(bodyCount(original.world)).toBe(2);
  removeJoint(copy.world, car(copy).rack!.column!.cardan!.intermediate!.upper);
  expect(() => getVehicleSteeringState(copy.world, car(copy))).toThrow(/Cardan/);
}, 60000);

it('rejects singular and impossible column geometries or invalid rotor properties', () => {
  for (const changes of [
    { bend: Math.PI / 2 },
    { bend: -Math.PI / 2 + 1e-8 },
    { lowerLength: 0.5 },
    { output: { mass: 0.4, inertia: [1, 0, 1] } },
    { phase: 1e308, intermediate: { ...geometry.intermediate, phaseOffset: 1e308 } },
  ]) {
    const doc = structuredClone(document);
    Object.assign(cardan(doc), changes);
    expect(() => loadScenario(JSON.stringify(doc), 'json')).toThrow();
  }
});

it('keeps both cross frames finite for a steeply inclined shaft in a leading rack', () => {
  const doc = structuredClone(document);
  const steering = doc.controllers[0]!.options.suspension.steering;
  steering.arm[2] = 0.15;
  steering.mount[1] = 0.15;
  const config = cardan(doc);
  config.bend = -Math.PI / 2 + 2e-6;
  config.phase = Math.PI / 2;
  const loaded = loadScenario(JSON.stringify(doc), 'json');
  const v = car(loaded),
    c = v.rack!.column!.cardan!;
  expect(v.rack!.travel).toBeGreaterThan(0);
  for (const h of [c.lower, c.intermediate!.upper]) {
    const frame = getUniversalJointState(loaded.world, h);
    expect(Math.hypot(...frame.axisA)).toBeCloseTo(1, 12);
    expect(Math.hypot(...frame.axisB)).toBeCloseTo(1, 12);
    expect(Math.abs(frame.error)).toBeLessThan(1e-12);
  }
  setVehicleSteering(loaded.world, v, 0.5);
  step(loaded.world, dt);
  const out = getVehicleSteeringState(loaded.world, v).column!;
  expect(out.driverTorque).toBeGreaterThan(0);
  expect(
    [out.cardan!.speed, out.cardan!.error, out.cardan!.drift, out.cardan!.outputTorque].every(
      Number.isFinite
    )
  ).toBe(true);
}, 60000);
