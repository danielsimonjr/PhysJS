import { expect, it } from 'bun:test';
import {
  createWorld,
  addBody,
  getPosition,
  applyVehicle,
  loadScenario,
  createWasmStepper,
  step,
  ros2Definition,
  ros2BodyState,
  ros2DriverInputs,
  ros2ActuatorState,
  ros2CraneState,
  readRos2DriverInputs,
  ros2VehicleInput,
  type Ros2Message,
} from '../src/index';
import bytes from './fixtures/ros2-chrono.json' with { type: 'json' };
import example from '../../examples/vehicle-shafts.json' with { type: 'json' };

const acceleration = { linear: [0.5, -9.75, 2], angular: [1, -4, 3] };
const control = { steering: -0.25, throttle: 0.75, braking: 0.125, clutch: 0.375 };
function compare(name: keyof typeof bytes, message: Ros2Message) {
  expect(message.stamp).toBe(2125000000n);
  expect(Buffer.from(message.data).toString('hex')).toBe(bytes[name]);
  expect(ros2Definition(message.type)).not.toContain('undefined');
}
it('matches Jazzy stamped and aggregate fields for a rotated ChBody with parent and local velocities', () => {
  const w = createWorld({ dims: 3 });
  w.time = 2.125;
  const body = addBody(w, {
    type: 'kinematic-velocity',
    position: [1.25, -2.5, 0.125],
    rotation: [0.5, 0.5, 0.5, 0.5],
    linearVelocity: [-3, 4, 5],
    angularVelocity: [6, -7, 8],
  });
  const data = ros2BodyState(w, body, 'rover', acceleration);
  for (const key of ['body', 'pose', 'twist', 'accel'] as const) compare(key, data[key]);
  expect(ros2Definition(data.body.type)).toContain('MSG: geometry_msgs/Accel');
  expect(() => ros2BodyState(w, body, '/rover', acceleration)).toThrow('frame');
  expect(() => ros2BodyState(w, body, 'rover', { linear: [1, 2], angular: [1, 2, 3] })).toThrow();
  expect(() => ros2BodyState(w, body, 'rover', { linear: [1, 2, 3], angular: [1, 2] })).toThrow();
  expect(() => ros2BodyState(createWorld({ dims: 2 }), body, 'rover', acceleration)).toThrow('3D');
});

it('matches the Chrono actuator and crane layouts including stride, offset and array lengths', () => {
  const state = { spool: -0.375, pressures: [4200000, 2300000] };
  const message = ros2ActuatorState(2.125, state, 42, 0.75);
  compare('actuator', message);
  expect(ros2Definition(message.type)).toContain('MSG: std_msgs/MultiArrayDimension');
  compare('crane', ros2CraneState(2.125, { stroke: -0.375, speed: 0.25 }));
  expect(() => ros2ActuatorState(0, { spool: 0, pressures: [1] }, 10, 1)).toThrow();
  expect(() => ros2CraneState(0, { stroke: 0, speed: Infinity })).toThrow();
});

it('receives driver inputs with short, multibyte and padded frame IDs in either endianness', () => {
  for (const [i, frameId] of ['', 'cab', 'left front', 'tête', 'driver_01'].entries()) {
    const message = ros2DriverInputs(2.125, control, frameId);
    compare(('command' + i) as keyof typeof bytes, message);
    const padded = new Uint8Array(message.data.length + 13);
    padded.set(message.data, 9);
    const data = padded.subarray(9, -4);
    const expected = { ...control, stamp: message.stamp, frameId };
    expect(readRos2DriverInputs(data)).toEqual(expected);
    data[1] = 0;
    for (const k of [4, 8, 12]) data.subarray(k, k + 4).reverse();
    for (let k = data.length - 32; k < data.length; k += 8) data.subarray(k, k + 8).reverse();
    expect(readRos2DriverInputs(data)).toEqual(expected);
  }
});

it('validates commands and rejects malformed headers, terminators, stamps and nonfinite controls', () => {
  const valid = Uint8Array.from(Buffer.from(bytes.command1, 'hex'));
  for (const bad of [valid.slice(0, 16), valid.slice(0, -1), new Uint8Array([...valid, 0])])
    expect(() => readRos2DriverInputs(bad)).toThrow();
  for (const [i, n] of [
    [1, 3],
    [2, 1],
    [12, 255],
    [16, 255],
    [17, 0],
    [19, 65],
    [11, 255],
  ] as const) {
    const data = valid.slice();
    data[i] = n;
    expect(() => readRos2DriverInputs(data)).toThrow();
  }
  for (const [i, key] of (['steering', 'throttle', 'braking', 'clutch'] as const).entries()) {
    for (const x of [NaN, 1.25, i === 0 ? -1.001 : -0.01]) {
      expect(() => ros2DriverInputs(0, { ...control, [key]: x })).toThrow();
      const data = valid.slice();
      new DataView(data.buffer).setFloat64(data.length - 32 + 8 * i, x, true);
      expect(() => readRos2DriverInputs(data)).toThrow();
    }
  }
});

it('applies recorded Jazzy commands to a shaft vehicle on both backends and selects the clutch convention', () => {
  const data = Buffer.from(bytes.command2, 'hex');
  const command = ros2VehicleInput(data, 'auto');
  expect(command).toEqual({ gear: 'auto', brake: 0.125, throttle: 0.75, steering: -0.25 });
  expect(ros2VehicleInput(data, 1, 'engagement').clutch).toBe(0.375);
  expect(ros2VehicleInput(data, 1, 'pedal').clutch).toBe(0.625);
  const sample = (advance: typeof step) => {
    const scene = loadScenario(JSON.stringify(example), 'json');
    const c = scene.controllers.get('road');
    if (c?.type !== 'wheeled') throw new Error('missing car');
    for (let i = 0; i < 16; i++) {
      applyVehicle(scene.world, c.vehicle, command, 0.001);
      advance(scene.world, 0.001);
    }
    return getPosition(scene.world, c.vehicle.chassis);
  };
  expect(sample(createWasmStepper())).toEqual(sample(step));
});
