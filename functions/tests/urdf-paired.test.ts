import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  applyTorque,
  checksum,
  commandUrdfActuator,
  commandUrdfMotor,
  commandUrdfTransmission,
  coupledTransmissionSensors,
  coupledTransmissionToActuators,
  coupledTransmissionToJoints,
  createWasmStepper,
  getJoint,
  getUrdfActuatorCoordinate,
  getUrdfTransmissionState,
  importUrdf,
  restore,
  setBodyEnabled,
  snapshot,
  step,
  type TransmissionState,
  type UrdfNode,
} from '../src/index';

function node(
  nodeName: string,
  attrs: Record<string, string> = {},
  ...childNodes: UrdfNode[]
): UrdfNode {
  return { nodeName, nodeType: 1, childNodes, getAttribute: (key) => attrs[key] ?? null };
}
function text(name: string, textContent: string): UrdfNode {
  return { ...node(name), textContent };
}
const link = (name: string, j: string) =>
  node(
    'link',
    { name },
    node(
      'inertial',
      {},
      node('mass', { value: j }),
      node('inertia', { ixx: j, iyy: j, izz: j, ixy: '0', ixz: '0', iyz: '0' })
    )
  );
const joint = (name: string, child: string, type: string) =>
  node(
    'joint',
    { name, type },
    node('parent', { link: 'base' }),
    node('child', { link: child }),
    node('axis', { xyz: '0 0 1' }),
    node('limit', { effort: '100', velocity: '10', lower: '-2', upper: '2' })
  );
function pair(
  index: number,
  overrides: { role?: string; actuator?: string; reduction?: string; defaults?: boolean } = {}
) {
  const diff = index !== 1;
  const slot = (joint: string, role: string, r: string, offset: string) =>
    node(
      'joint',
      { name: joint },
      text('role', role),
      text('hardwareInterface', 'hardware_interface/EffortJointInterface'),
      ...(overrides.defaults ? [] : [text('mechanicalReduction', r), text('offset', offset)]),
      ...(index === 2 ? [node('ignoreTransmissionAbsoluteEncoder')] : [])
    );
  const motor = (name: string, role: string, reduction: string) =>
    node('actuator', { name }, text('role', role), text('mechanicalReduction', reduction));
  return node(
    'transmission',
    { name: 'pair' },
    text(
      'type',
      'transmission_interface/' + (diff ? 'Differential' : 'FourBarLinkage') + 'Transmission'
    ),
    slot('pitch', overrides.role ?? 'joint2', diff ? '-1.25' : '.5', diff ? '-.175' : '.1'),
    slot('roll', 'joint1', diff ? '.5' : '-1.5', diff ? '.2' : '-.3'),
    motor('A', 'actuator1', diff ? '-3' : '4'),
    motor(overrides.actuator ?? 'B', 'actuator2', overrides.reduction ?? (diff ? '2' : '-2'))
  );
}
const document = (type: string, ...tx: UrdfNode[]) => ({
  documentElement: node(
    'robot',
    { name: 'paired_drive' },
    node('link', { name: 'base' }),
    link('left', '2'),
    link('right', '3'),
    joint('roll', 'left', type),
    joint('pitch', 'right', type),
    ...tx
  ),
});
const make = (kind: number, type = 'continuous') =>
  importUrdf(document(type, pair(kind)), { gravity: [0, 0, 0] });
const samples = (name: string) =>
  readFileSync(new URL('./fixtures/' + name + '-paired.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((s) => s.split(',').map(Number));
const power = (states: readonly TransmissionState[]) =>
  states.reduce((sum, s) => sum + s.speed * s.effort, 0);
const values = (states: readonly TransmissionState[]) =>
  states.flatMap((s) => [s.position, s.speed, s.effort]);
const wasm = createWasmStepper();

it('reproduces ROS Control 0.20 differential and four-bar conversions, absolute encoders and torque sensors', () => {
  const rows = samples('ros-control');
  expect(rows).toHaveLength(15);
  for (const row of rows) {
    const tx = make(row[0]!).coupledTransmissions!.get('pair')!;
    expect(tx.joints).toEqual(['roll', 'pitch']);
    expect(tx.actuators).toEqual(['A', 'B']);
    expect(tx.jointInterfaces[0]).toEqual(['hardware_interface/EffortJointInterface']);
    const s = row[1]! - 1.25;
    const actuators = [
      { position: 0.125 + s, speed: -0.25 + 1.5 * s, effort: 4.25 * s },
      { position: 2 - s, speed: 3.75 - 0.5 * s, effort: 1.5 - s },
    ] as const;
    const joints = [
      { position: 0.5 - s, speed: -1.5 * s, effort: 3.75 - s },
      { position: -0.75 + s, speed: 0.25 + s, effort: 0.5 * s },
    ] as const;
    const measured = coupledTransmissionToJoints(tx, actuators, 'ros');
    const inverse = coupledTransmissionToActuators(tx, joints, 'ros');
    const sensor = coupledTransmissionSensors(tx, [s + 0.5, 0.25 - s], [0.5 * s, -1.25]);
    const actual = [
      ...values(measured),
      ...sensor.absolutePosition,
      ...sensor.torqueSensor,
      ...values(inverse),
    ];
    actual.forEach((x, i) => expect(x).toBeCloseTo(row[i + 2]!, 12));
    const physical = coupledTransmissionToJoints(tx, actuators);
    expect(power(physical)).toBeCloseTo(power(actuators), 12);
    if (tx.type === 'fourBar')
      expect(Math.abs(power(measured) - power(actuators))).toBeGreaterThan(0.01);
    else expect(physical).toEqual(measured);
    for (const mode of ['physical', 'ros'] as const) {
      const back = coupledTransmissionToActuators(
        tx,
        coupledTransmissionToJoints(tx, actuators, mode),
        mode
      );
      values(back).forEach((x, i) => expect(x).toBeCloseTo(values(actuators)[i]!, 12));
    }
  }
});

it('drives and back-drives two Chrono shaft inertias by virtual work on both steppers', () => {
  const rows = samples('chrono-urdf');
  expect(rows).toHaveLength(12);
  for (const advance of [step, wasm])
    for (const family of [0, 1]) {
      const robot = make(family),
        w = robot.world;
      for (let k = 1; k <= 120; k++) {
        const target =
          k <= 40 ? ([1.5, -0.5] as const) : k <= 80 ? ([-0.75, 1.25] as const) : ([0, 0] as const);
        const accepted = commandUrdfTransmission(robot, 'pair', { mode: 'effort', target })!;
        accepted.forEach((x, i) => expect(x).toBeCloseTo(target[i]!, 12));
        if (k > 80) {
          applyTorque(w, robot.bodies.get('left')!, [0, 0, 3]);
          commandUrdfMotor(robot, 'pitch', { mode: 'effort', target: -2 });
        }
        advance(w, 1 / 240);
        const row = rows.find((r) => r[0] === family && r[1] === k);
        if (!row) continue;
        const tx = robot.coupledTransmissions!.get('pair')!;
        const load = coupledTransmissionToJoints(tx, [
          { position: 0, speed: 0, effort: target[0] },
          { position: 0, speed: 0, effort: target[1] },
        ]);
        const state = getUrdfTransmissionState(robot, 'pair', [load[0].effort, load[1].effort]);
        const actual = [
          ...values(state.joints),
          ...state.actuators.flatMap((a) => [a.position, a.speed]),
        ];
        actual.forEach((x, i) => expect(x).toBeCloseTo(row[i + 2]!, 10));
        expect(power(state.joints)).toBeCloseTo(power(state.actuators), 10);
        const a = getUrdfActuatorCoordinate(robot, 'A');
        expect(a.position).toBe(state.actuators[0].position);
        expect(a.speed).toBe(state.actuators[0].speed);
      }
    }
}, 15000);

it('maps position and speed requests through joint limits and reads back solved motor reactions', () => {
  for (const family of [0, 1])
    for (const type of ['continuous', 'prismatic']) {
      const robot = make(family, type),
        w = robot.world;
      const tx = robot.coupledTransmissions!.get('pair')!;
      const [a, b] = coupledTransmissionToActuators(tx, [
        { position: 0.05, speed: 0.5, effort: 0 },
        { position: -0.08, speed: -0.8, effort: 0 },
      ]);
      const command = commandUrdfTransmission(robot, 'pair', {
        mode: 'position',
        target: [a.position, b.position],
        dt: 0.1,
      })!;
      expect(command[0]).toBeCloseTo(a.speed, 10);
      expect(command[1]).toBeCloseTo(b.speed, 10);
      step(w, 0.1);
      const state = getUrdfTransmissionState(robot, 'pair');
      expect(state.actuators[0].position).toBeCloseTo(a.position, 10);
      expect(state.actuators[1].position).toBeCloseTo(b.position, 10);
      expect(state.joints[0].effort).toBeCloseTo(10, 9);
      expect(state.joints[1].effort).toBeCloseTo(-24, 9);
      expect(power(state.joints)).toBeCloseTo(power(state.actuators), 9);
      const saved = snapshot(w);
      const speed = commandUrdfTransmission(robot, 'pair', {
        mode: 'speed',
        target: [200, -120],
        maxJointEffort: [2, 3],
      })!;
      const speeds = coupledTransmissionToJoints(tx, [
        { position: 0, speed: speed[0], effort: 0 },
        { position: 0, speed: speed[1], effort: 0 },
      ]);
      expect(Math.max(Math.abs(speeds[0].speed), Math.abs(speeds[1].speed))).toBeCloseTo(10, 10);
      wasm(w, 0.001);
      const next = getUrdfTransmissionState(robot, 'pair');
      expect(Math.abs(next.joints[0].effort)).toBeLessThanOrEqual(2 + 1e-12);
      expect(Math.abs(next.joints[1].effort)).toBeLessThanOrEqual(3 + 1e-12);
      commandUrdfTransmission(robot, 'pair');
      for (const name of tx.joints)
        expect(getJoint(w, robot.joints.get(name)!)!.motor).toBeUndefined();
      restore(w, saved);
      expect(getUrdfTransmissionState(robot, 'pair')).toEqual(state);
    }
});

it('limits the pair coherently and rejects invalid commands without replacing either motor', () => {
  const robot = make(0),
    w = robot.world;
  expect(
    commandUrdfTransmission(robot, 'pair', { mode: 'effort', target: [12, -4], maxEffort: [3, 3] })
  ).toEqual([3, -1]);
  const both = commandUrdfTransmission(robot, 'pair', {
    mode: 'effort',
    target: [-400, 200],
    maxJointEffort: [20, 25],
  })!;
  expect(both[0]).toBeCloseTo(-10, 10);
  expect(both[1]).toBeCloseTo(5, 10);
  commandUrdfTransmission(robot, 'pair', { mode: 'speed', target: [1, 2] });
  const before = checksum(w);
  for (const command of [
    { mode: 'position', target: [1, 1], dt: 0 },
    { mode: 'speed', target: [0, NaN] },
    { mode: 'effort', target: [1, Number.MAX_VALUE] },
    { mode: 'speed', target: [0, 0], maxJointEffort: [2, -1] },
  ] as const)
    expect(() => commandUrdfTransmission(robot, 'pair', command)).toThrow();
  expect(() => commandUrdfActuator(robot, 'A', { mode: 'effort', target: 1 })).toThrow(/paired/);
  expect(checksum(w)).toBe(before);
  setBodyEnabled(w, robot.bodies.get('right')!, false);
  const paused = checksum(w);
  expect(() => commandUrdfTransmission(robot, 'pair', { mode: 'effort', target: [1, 2] })).toThrow(
    /disabled/
  );
  expect(checksum(w)).toBe(paused);
});

it('requires independent, named roles and valid signed reductions across all bindings', () => {
  for (const bad of [
    { role: 'joint1' },
    { role: 'joint3' },
    { actuator: 'A' },
    { reduction: '0' },
    { reduction: 'NaN' },
  ]) {
    expect(() => importUrdf(document('continuous', pair(0, bad)))).toThrow();
  }
  expect(() => importUrdf(document('continuous', pair(0), pair(1)))).toThrow();
  expect(() => importUrdf(document('continuous', pair(1)), { chronoMotors: ['roll'] })).toThrow(
    /authored/
  );
  const robot = importUrdf(document('continuous', pair(0, { defaults: true })));
  const tx = robot.coupledTransmissions!.get('pair')!;
  expect(tx.jointReduction).toEqual([1, 1]);
  expect(tx.offsets).toEqual([0, 0]);
  expect(() =>
    coupledTransmissionToJoints({ ...tx, jointReduction: [1, 0] }, [
      { position: 0, speed: 1, effort: 0 },
      { position: 0, speed: 0, effort: 0 },
    ])
  ).toThrow();
});
