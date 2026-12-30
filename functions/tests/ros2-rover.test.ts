import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import samples from './fixtures/ros2-rover.json' with { type: 'json' };
import {
  addBody,
  createWorld,
  createWasmStepper,
  importUrdf,
  getJointCoordinate,
  step,
  checksum,
  type UrdfNode,
  type Ros2ViperState,
  ros2ViperState,
  ros2ViperTorques,
  ros2Definition,
  ros2ViperDriver,
  ros2ViperControl,
  ros2RassorDriver,
  ros2RoverState,
  readRos2ViperDriver,
  readRos2ViperControl,
  readRos2RassorDriver,
  applyRos2RassorDriver,
  applyRos2ViperDriver,
} from '../src/index';

const bytes = (key: string) =>
  Uint8Array.from(Buffer.from(samples[key as keyof typeof samples], 'hex'));
const hex = (data: Uint8Array) => Buffer.from(data).toString('hex');

it('round trips all bounded command lengths against generated Jazzy messages', () => {
  for (let i = 0; i <= 4; i++) {
    const a = bytes('control' + i);
    const input = readRos2ViperControl(a);
    expect(input.steering).toHaveLength(i);
    const dc = ros2ViperControl(0, input);
    expect(dc.data).toEqual(a);
    expect(ros2Definition(dc.type)).toContain('MSG: chrono_ros_interfaces/ViperSteeringCommand');
    const b = bytes('turn' + i);
    expect(ros2ViperDriver(0, readRos2ViperDriver(b)).data).toEqual(b);
    const c = bytes('excavate' + i);
    const set = readRos2RassorDriver(c);
    expect(set.wheels).toHaveLength(i);
    expect(set.arms).toHaveLength(i >> 1);
    const speed = ros2RassorDriver(0, set);
    expect(speed.data).toEqual(c);
    expect(ros2Definition(speed.type)).toContain('MSG: chrono_ros_interfaces/RassorSpeedDriverArm');
  }
  const all = readRos2ViperDriver(bytes('all'));
  expect(all.steering).toEqual([{ wheelId: 4, angle: 0.125 }]);
  const state = ros2ViperState(
    undefined,
    ros2ViperControl(0, { ...readRos2ViperControl(bytes('dc1')), ...all }).data
  );
  expect(state.steering).toEqual([0.125, 0.125, 0.125, 0.125]);
  const w = createWorld({ dims: 3 });
  const b = addBody(w, {
    type: 'kinematic-velocity',
    position: [1.25, 0, 0],
    linearVelocity: [0, -2.5, 0],
  });
  for (const key of ['Viper', 'Rassor'] as const) {
    const sample = ros2RoverState(w, b, key, { linear: [0, 0, 0], angular: [0, 0, 3.75] });
    expect(hex(sample.data)).toBe(samples[key]);
    expect(ros2Definition(sample.type)).toContain('MSG: geometry_msgs/Accel');
  }
});

it('follows 256 Chrono Viper rotor samples across reversal, overspeed, individual settings and steering saturation', () => {
  const rows = readFileSync(new URL('./fixtures/chrono-viper.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
  expect(rows).toHaveLength(256);
  let state: Ros2ViperState | undefined;
  for (let n = 0; n < 64; n++) {
    const data = rows.slice(4 * n, 4 * n + 4);
    const old = JSON.stringify(state);
    const next: Ros2ViperState = ros2ViperState(state, n % 8 ? undefined : bytes('dc' + n / 8));
    expect(JSON.stringify(state)).toBe(old);
    state = next;
    const torques = ros2ViperTorques(
      state,
      data.map((row) => -row[2]!)
    );
    for (const [i, r] of data.entries()) {
      expect(r.slice(0, 2)).toEqual([n, i]);
      expect(Math.abs(torques[i]! + r[3]!)).toBeLessThan(1e-12);
      expect(state.steering[i]).toBeCloseTo(r[4]!, 14);
      expect(state.lifting).toBe(r[5]!);
    }
  }
});

function el(nodeName: string, attrs: Record<string, string>, ...childNodes: UrdfNode[]): UrdfNode {
  return { nodeName, nodeType: 1, childNodes, getAttribute: (key) => attrs[key] ?? null };
}
const wheels = ['w0', 'w1', 'w2', 'w3'],
  steering = ['s0', 's1', 's2', 's3'],
  lifts = ['l0', 'l1', 'l2', 'l3'];
const viper = { wheels, steering, lifts };
const rassor = { wheels, arms: steering.slice(0, 2), drums: lifts.slice(0, 2) };
function fixture() {
  const children = [el('link', { name: 'root' })];
  for (const name of [...wheels, ...steering, ...lifts]) {
    children.push(
      el(
        'link',
        { name },
        el(
          'inertial',
          {},
          el('mass', { value: '1' }),
          el('inertia', { ixx: '1', iyy: '1', izz: '1', ixy: '0', ixz: '0', iyz: '0' })
        )
      ),
      el(
        'joint',
        { name, type: 'continuous' },
        el('parent', { link: 'root' }),
        el('child', { link: name }),
        el('limit', { effort: '100', velocity: '10' })
      )
    );
  }
  return importUrdf(
    { documentElement: el('robot', { name: 'test' }, ...children) },
    { gravity: [0, 0, 0] }
  );
}
for (const advance of [step, createWasmStepper()]) {
  it('drives URDF wheels, drums and lift joints within actuator limits and holds omitted axes', () => {
    const robot = fixture();
    const speed = (key: string) => getJointCoordinate(robot.world, robot.joints.get(key)!).speed;
    const state = ros2ViperState(undefined, bytes('dc0'));
    applyRos2ViperDriver(robot, viper, state, 0.01);
    advance(robot.world, 0.01);
    expect(speed('w0')).toBeCloseTo(1, 7);
    expect(speed('w2')).toBeCloseTo(0.7, 7);
    expect(speed('l2')).toBeCloseTo(-1, 7);
    expect(speed('s0')).toBeCloseTo(1, 7);
    applyRos2RassorDriver(robot, rassor, bytes('excavate4'));
    for (let i = 0; i < 5; i++) advance(robot.world, 0.01);
    expect(speed('w0')).toBeCloseTo(2.5, 7);
    expect(speed('l0')).toBeCloseTo(-1.5, 7);
    expect(speed('s1')).toBeCloseTo(-0.125, 7);
    applyRos2RassorDriver(robot, rassor, bytes('excavate0'));
    advance(robot.world, 0.01);
    expect(speed('w0')).toBeCloseTo(2.5, 7);
  });
}
it('rejects invalid or partial sequences, bad motors and stale bindings before committing commands', () => {
  const robot = fixture(),
    before = checksum(robot.world);
  for (const [name, decode] of [
    ['control4', readRos2ViperControl],
    ['excavate4', readRos2RassorDriver],
  ] as const) {
    const data = bytes(name);
    expect(() => decode(data.slice(0, -1))).toThrow();
    expect(() => decode(new Uint8Array([...data, 0]))).toThrow();
    data[4] = 5;
    expect(() => decode(data)).toThrow();
  }
  const state = ros2ViperState();
  expect(() => ros2ViperTorques({ ...state, noLoadSpeed: [1, 2, 0, 3] }, [1, 2, 3, 4])).toThrow();
  expect(() =>
    applyRos2ViperDriver(robot, { ...viper, lifts: ['l0', 'l1', 'l2', 'missing'] }, state, 0.01)
  ).toThrow();
  expect(() =>
    applyRos2RassorDriver(robot, { ...rassor, arms: ['s0', 'w0'] }, bytes('excavate4'))
  ).toThrow();
  expect(checksum(robot.world)).toBe(before);
  step(robot.world, 0.01);
  for (const h of robot.joints.values()) expect(getJointCoordinate(robot.world, h).speed).toBe(0);
});
