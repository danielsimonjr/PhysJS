import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  createWorld,
  createRos2VelocityController,
  createWasmStepper,
  getLinearVelocity,
  getAngularVelocity,
  getPosition,
  getRotation,
  removeBody,
  ros2Twist,
  step,
} from '../src/index';
import commands from './fixtures/ros2-commands.json';

const trace = readFileSync(new URL('./fixtures/chrono-ros2-drive.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));

it('drives the same path as a Chrono 10 rigid body with commands serialized by ROS 2 Jazzy', () => {
  expect(trace).toHaveLength(65);
  for (const advance of [step, createWasmStepper({ simd: 'off' }), createWasmStepper()]) {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'kinematic-velocity' });
    const drive = createRos2VelocityController(world, body, { timeout: 0.205 });
    let position = 0,
      rotation = 0;
    for (const [tick, active, ...expected] of trace) {
      const command = commands.find((sample) => sample.tick === tick! - 1);
      if (command) drive.receive(Buffer.from(command.cdr, 'hex'));
      expect(drive.apply()).toBe(Boolean(active));
      advance(world, 0.01);
      const pose = [...getPosition(world, body), ...getRotation(world, body)];
      expect(pose).toHaveLength(7);
      for (const [j, v] of pose.entries()) {
        const e = Math.abs(v - expected[j]!);
        if (j < 3) position = Math.max(position, e);
        else rotation = Math.max(rotation, e);
      }
    }
    expect(position).toBeLessThan(2e-13);
    expect(rotation).toBeLessThan(2e-13);
  }
});

it('applies unstamped commands in the specified frame and stops at the timeout', () => {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(world, { type: 'kinematic-velocity', rotation: [0, 0, 0, 1] });
  const drive = createRos2VelocityController(world, body, { frame: 'world', timeout: 0.125 });
  const data = ros2Twist(1000, [1, 2, 3], [0, 0, 1]).data;
  drive.receive(data);
  data.fill(0);
  expect(drive.apply()).toBe(true);
  expect([...getLinearVelocity(world, body)]).toEqual([1, 2, 3]);
  step(world, 0.0625);
  expect(() => drive.receive(data.slice(4))).toThrow('Twist');
  step(world, 0.0625);
  expect(drive.apply()).toBe(false);
  expect([...getLinearVelocity(world, body)]).toEqual([0, 0, 0]);
  expect([...getAngularVelocity(world, body)]).toEqual([0, 0, 0]);
  drive.receive(ros2Twist(0, [3, 0, 0], [1, 0, 0]).data);
  drive.apply();
  drive.stop();
  expect([...getLinearVelocity(world, body)]).toEqual([0, 0, 0]);
  expect([...getAngularVelocity(world, body)]).toEqual([0, 0, 0]);
  expect(drive.apply()).toBe(false);
  removeBody(world, body);
  expect(() => drive.apply()).toThrow();
});

it('rejects dynamic and planar bodies and invalid timeouts', () => {
  for (const dims of [2, 3] as const) {
    const world = createWorld({ dims });
    const body = addBody(world, { type: dims === 2 ? 'kinematic-velocity' : 'dynamic' });
    expect(() => createRos2VelocityController(world, body)).toThrow('kinematic');
    expect(() => createRos2VelocityController(world, body, { timeout: 0 })).toThrow('timeout');
  }
});
