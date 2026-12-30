/** Two-actuator coordinate and load mappings in ROS Control role order. */
import { bodyPose, directionToWorld } from './collision/pose';
import { dot } from './collision/vector';
import { PendingLoads } from './dynamics/pending-loads';
import { getJoint, getJointCoordinate, getJointReaction } from './joints/joints';
import type { UrdfRobot } from './urdf';
import { prepareUrdfMotor, type UrdfMotorCommand } from './urdf-motor';
import type { TransmissionState } from './urdf-transmission';
import { isBodyEnabled } from './world/bodies';
import { readValue, requireRecord, rejectUnknownKeys } from './world/validate';

type Pair<T = number> = readonly [T, T];

/** Signed actuator and joint reductions in role order. Offsets use joint units. */
export interface CoupledTransmission {
  readonly type: 'differential' | 'fourBar';
  readonly actuatorReduction: Pair;
  readonly jointReduction: Pair;
  readonly offsets: Pair;
  readonly ignoreTransmissionAbsoluteEncoder?: boolean;
}

/** Two actuators and joints sorted by their XML roles. */
export interface UrdfCoupledTransmission extends CoupledTransmission {
  readonly name: string;
  readonly joints: Pair<string>;
  readonly actuators: Pair<string>;
  readonly jointInterfaces: Pair<readonly string[]>;
  readonly actuatorInterfaces: Pair<readonly string[]>;
}

/** ROS Control 0.20.0 uses a distinct effort convention for four-bar linkages. */
export type TransmissionEffortConvention = 'physical' | 'ros';

function checked(x: number) {
  if (!Number.isFinite(x)) throw new RangeError('invalid coupled transmission value');
  return x;
}
function pair(name: string, v: unknown, rule: 'nonNegative' | 'finite' = 'finite') {
  const values = readValue(name, v, { components: 2, rule });
  return [values[0]!, values[1]!] as const;
}
function factors(tx: CoupledTransmission, convention: TransmissionEffortConvention) {
  if (tx.type !== 'differential' && tx.type !== 'fourBar')
    throw new RangeError('unknown coupled transmission type');
  if (convention !== 'physical' && convention !== 'ros')
    throw new RangeError('unknown effort convention');
  if (
    tx.ignoreTransmissionAbsoluteEncoder !== undefined &&
    (typeof tx.ignoreTransmissionAbsoluteEncoder !== 'boolean' ||
      (tx.type !== 'differential' && tx.ignoreTransmissionAbsoluteEncoder))
  )
    throw new RangeError('absolute encoder bypass requires a differential');
  const [a, b] = pair('actuator reduction', tx.actuatorReduction);
  const [u, v] = pair('joint reduction', tx.jointReduction);
  const [x, y] = pair('joint offsets', tx.offsets);
  if (!a || !b || !u || !v) throw new RangeError('zero transmission reduction');
  return { a, b, u, v, x, y };
}

function verify(states: Pair<TransmissionState>) {
  if (!Array.isArray(states) || states.length !== 2)
    throw new TypeError('expected two transmission states');
  for (const s of states) {
    checked(s.position);
    checked(s.speed);
    checked(s.effort);
  }
  return states;
}

function ports(p: Pair, w: Pair, t: Pair): Pair<TransmissionState> {
  return verify([
    { position: p[0], speed: w[0], effort: t[0] },
    { position: p[1], speed: w[1], effort: t[1] },
  ]);
}

/** Transform from actuator to joint space. The default effort map preserves power. */
export function coupledTransmissionToJoints(
  tx: CoupledTransmission,
  states: Pair<TransmissionState>,
  convention: TransmissionEffortConvention = 'physical'
) {
  const { a, b, u, v, x, y } = factors(tx, convention);
  const [l, r] = verify(states);
  const differential = tx.type === 'differential';
  const transform = (p: number, q: number): Pair =>
    differential
      ? [(p / a + q / b) / (2 * u), (p / a - q / b) / (2 * v)]
      : [p / (u * a), (q / b - p / (u * a)) / v];
  const [p, q] = transform(l.position, r.position);
  const s = l.effort * a,
    t = r.effort * b;
  const effort: Pair = differential
    ? [u * (s + t), v * (s - t)]
    : convention === 'ros'
      ? [u * s, v * (t - u * s)]
      : [u * s + t, v * t];
  return ports([p + x, q + y], transform(l.speed, r.speed), effort);
}

/** Transform from joint to actuator space, including back-driven motion and torque. */
export function coupledTransmissionToActuators(
  tx: CoupledTransmission,
  states: Pair<TransmissionState>,
  convention: TransmissionEffortConvention = 'physical'
) {
  const { a, b, u, v, x, y } = factors(tx, convention);
  const [l, r] = verify(states);
  const differential = tx.type === 'differential';
  const transform = (p: number, q: number): Pair =>
    differential ? [(p * u + q * v) * a, (p * u - q * v) * b] : [p * u * a, (p + q * v) * b];
  const s = l.effort / u,
    t = r.effort / v;
  const effort: Pair = differential
    ? [(s + t) / (2 * a), (s - t) / (2 * b)]
    : convention === 'ros'
      ? [s / a, (l.effort + t) / b]
      : [(l.effort - t) / (u * a), t / b];
  return ports(transform(l.position - x, r.position - y), transform(l.speed, r.speed), effort);
}

/** ROS absolute encoders and torque sensors. Differential bypass swaps the absolute channels. */
export function coupledTransmissionSensors(
  tx: CoupledTransmission,
  absolutePosition: Pair,
  torqueSensor: Pair
) {
  const p = pair('absolute position', absolutePosition),
    t = pair('torque sensor', torqueSensor);
  const [l, r] = coupledTransmissionToJoints(tx, ports(p, [0, 0], t), 'ros');
  return {
    absolutePosition: tx.ignoreTransmissionAbsoluteEncoder
      ? ([p[1], p[0]] as const)
      : ([l.position, r.position] as const),
    torqueSensor: [l.effort, r.effort] as const,
  };
}

function binding(robot: UrdfRobot, name: string) {
  const tx = robot.coupledTransmissions?.get(name);
  if (!tx) throw new RangeError('unknown paired URDF transmission ' + name);
  return tx;
}

/** Live joint and actuator state. By default effort reads the last velocity
 * motor reaction. Pass measured joint efforts for externally applied loads. */
export function getUrdfTransmissionState(robot: UrdfRobot, name: string, jointEfforts?: Pair) {
  const tx = binding(robot, name),
    world = robot.world;
  const efforts = jointEfforts === undefined ? undefined : pair('joint efforts', jointEfforts);
  const read = (i: 0 | 1): TransmissionState => {
    const handle = robot.joints.get(tx.joints[i]);
    const joint = handle === undefined ? undefined : getJoint(world, handle);
    if (!joint || handle === undefined || (joint.type !== 'hinge' && joint.type !== 'prismatic'))
      throw new RangeError('missing transmission joint');
    const axis = directionToWorld(bodyPose(world, joint.bodyA), joint.localAxisA);
    const motor = getJointReaction(world, handle, 'motor');
    const effort = efforts?.[i] ?? dot(axis, joint.type === 'hinge' ? motor.torque : motor.force);
    return { ...getJointCoordinate(world, handle), effort };
  };
  const joints = [read(0), read(1)] as const;
  return { joints, actuators: coupledTransmissionToActuators(tx, joints) };
}

/** Paired targets use actuator units. Motor caps are per joint. Open-loop
 * effort commands can additionally bound each actuator. */
export type UrdfTransmissionCommand = {
  readonly target: Pair;
  readonly maxJointEffort?: Pair;
} & (
  | { readonly mode: 'effort'; readonly maxEffort?: Pair }
  | { readonly mode: 'speed' }
  | { readonly mode: 'position'; readonly dt: number }
);

/** Submit one complete command in actuator role order. Report accepted
 * actuator speeds or efforts. Omit the command to release both drives. */
export function commandUrdfTransmission(
  robot: UrdfRobot,
  name: string,
  command?: UrdfTransmissionCommand
): Pair | undefined {
  const tx = binding(robot, name);
  const loads = new PendingLoads(robot.world);
  const plan = (i: 0 | 1, c?: UrdfMotorCommand) =>
    prepareUrdfMotor(robot, tx.joints[i], c, 1, loads);
  if (command === undefined) {
    const release = [plan(0), plan(1)];
    for (const p of release) p.install();
    return;
  }
  requireRecord('transmission command', command);
  const { mode } = command;
  if (mode !== 'effort' && mode !== 'speed' && mode !== 'position')
    throw new TypeError('invalid paired actuator command');
  rejectUnknownKeys(
    'transmission command',
    command,
    new Set([
      'mode',
      'target',
      'maxJointEffort',
      ...(mode === 'position' ? ['dt'] : mode === 'effort' ? ['maxEffort'] : []),
    ])
  );
  const requested = pair('actuator targets', command.target);
  const jointCaps =
    command.maxJointEffort === undefined
      ? undefined
      : pair('joint effort limits', command.maxJointEffort, 'nonNegative');
  for (const id of tx.joints) {
    const handle = robot.joints.get(id);
    const joint = handle === undefined ? undefined : getJoint(robot.world, handle);
    if (
      !joint ||
      !isBodyEnabled(robot.world, joint.bodyA) ||
      !isBodyEnabled(robot.world, joint.bodyB)
    )
      throw new RangeError('missing or disabled transmission joint');
  }
  const zero = [0, 0] as const;
  const field = mode === 'effort' ? 'effort' : mode === 'position' ? 'position' : 'speed';
  const input = (i: 0 | 1) => ({ position: 0, speed: 0, effort: 0, [field]: requested[i] });
  const mapped = coupledTransmissionToJoints(tx, [input(0), input(1)]);
  let scale = 1;
  if (mode === 'effort') {
    const caps =
      command.maxEffort === undefined
        ? undefined
        : pair('actuator effort limits', command.maxEffort, 'nonNegative');
    // Scale both torques together so clipping preserves the differential split.
    for (const i of [0, 1] as const) {
      const effort = mapped[i].effort;
      const jointLimit = Math.min(
        jointCaps?.[i] ?? Infinity,
        robot.ratings.get(tx.joints[i])?.effort ?? Infinity
      );
      if (effort) scale = Math.min(scale, jointLimit / Math.abs(effort));
      if (caps && requested[i]) scale = Math.min(scale, caps[i] / Math.abs(requested[i]));
    }
  }
  const stage = (i: 0 | 1) => {
    const target = mapped[i][field] * scale;
    const cap = jointCaps && { maxEffort: jointCaps[i] };
    return mode === 'position'
      ? plan(i, { mode, target, dt: command.dt, ...cap })
      : plan(i, { mode, target, ...cap });
  };
  const left = stage(0),
    right = stage(1);
  const applied = [left.output!, right.output!] as const;
  const feedback = coupledTransmissionToActuators(
    tx,
    ports(tx.offsets, mode === 'effort' ? zero : applied, mode === 'effort' ? applied : zero)
  );
  const key = mode === 'effort' ? 'effort' : 'speed';
  left.install();
  right.install();
  loads.commit();
  return [feedback[0][key], feedback[1][key]];
}
