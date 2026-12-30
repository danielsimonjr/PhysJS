/** Commands for scalar motors in an imported URDF tree. */
import { bodyPose, directionToWorld, pointToWorld } from './collision/pose';
import { neg, scale } from './collision/vector';
import { PendingLoads } from './dynamics/pending-loads';
import { getJoint, getJointCoordinate, setJointMotor } from './joints/joints';
import type { UrdfRobot } from './urdf';
import { requireRecord, rejectUnknownKeys } from './world/validate';

/** Motor targets and effort limits for a robot joint. */
export type UrdfMotorCommand = {
  /** Maximum force (N) or torque (N m). May further restrict a joint's effort rating. */
  readonly maxEffort?: number;
} & (
  | { readonly mode: 'speed'; readonly target: number }
  | { readonly mode: 'position'; readonly target: number; readonly dt: number }
  | { readonly mode: 'effort'; readonly target: number }
);

const limit = (x: number, bound: number) => Math.max(-bound, Math.min(bound, x));

/**
 * Sample a motor command before advancing the world. The position target is
 * the desired coordinate at the end of dt. Speed persists until changed or
 * disabled. Efforts accumulate for one step. Returns the limited speed or
 * effort, or undefined when releasing a drive.
 */
export function commandUrdfMotor(robot: UrdfRobot, name: string, command?: UrdfMotorCommand) {
  return driveUrdfMotor(robot, name, command, 1);
}

/** Convert limited joint output to shaft units before changing the motor or applying loads. */
export function driveUrdfMotor(
  robot: UrdfRobot,
  name: string,
  command: UrdfMotorCommand | undefined,
  reduction: number
) {
  const loads = new PendingLoads(robot.world);
  const plan = prepareUrdfMotor(robot, name, command, reduction, loads);
  plan.install();
  loads.commit();
  return plan.output;
}

/** Stage scalar motors and all reaction loads so a paired command is atomic. */
export function prepareUrdfMotor(
  robot: UrdfRobot,
  name: string,
  command: UrdfMotorCommand | undefined,
  reduction: number,
  loads: PendingLoads
) {
  const { world } = robot;
  const handle = robot.joints.get(name),
    ratings = robot.ratings.get(name);
  if (handle === undefined || !ratings) throw new RangeError('expected a scalar URDF joint');
  const joint = getJoint(world, handle);
  if (!joint || (joint.type !== 'hinge' && joint.type !== 'prismatic'))
    throw new RangeError('missing URDF joint');
  if (command === undefined) {
    return { output: undefined, install: () => setJointMotor(world, handle) };
  }
  requireRecord('URDF motor', command);
  const { mode, target, maxEffort } = command;
  rejectUnknownKeys(
    'URDF motor',
    command,
    new Set(['mode', 'target', 'maxEffort', ...(mode === 'position' ? ['dt'] : [])])
  );
  if (!Number.isFinite(target)) throw new RangeError('invalid motor target');
  if (maxEffort !== undefined && !(Number.isFinite(maxEffort) && maxEffort >= 0))
    throw new RangeError('invalid motor effort limit');
  const chrono = robot.chronoMotors.has(name);
  const cap = Math.min(chrono ? Infinity : (ratings.effort ?? Infinity), maxEffort ?? Infinity);
  if (mode === 'effort') {
    const effort = limit(target, cap);
    const output = effort / reduction;
    if (!Number.isFinite(output)) throw new RangeError('invalid transmission output');
    const axis = directionToWorld(bodyPose(world, joint.bodyA), joint.localAxisA);
    const load = scale(axis, effort);
    if (!load.every(Number.isFinite)) throw new RangeError('invalid motor load');
    if (joint.type === 'hinge') {
      loads.add(joint.bodyB, [0, 0, 0], load);
      loads.add(joint.bodyA, [0, 0, 0], neg(load));
    } else {
      // The parent reaction acts on the same line as the child load.
      // Using a shared point also conserves angular momentum with drift.
      const p = pointToWorld(bodyPose(world, joint.bodyB), joint.localAnchorB);
      loads.atPoint(joint.bodyB, load, p);
      loads.atPoint(joint.bodyA, neg(load), p);
    }
    return { output, install: () => setJointMotor(world, handle) };
  }
  if (mode !== 'speed' && mode !== 'position') throw new TypeError('unsupported URDF motor mode');
  if (!Number.isFinite(cap))
    throw new RangeError('URDF motor requires an explicit maxEffort or active effort rating');
  let speed = target;
  if (mode === 'position') {
    if (!(Number.isFinite(command.dt) && command.dt > 0)) throw new RangeError('invalid motor dt');
    const stops = joint.limits;
    const desired = stops ? Math.max(stops[0], Math.min(stops[1], target)) : target;
    speed = (desired - getJointCoordinate(world, handle).position) / command.dt;
  }
  const requested = limit(speed, chrono ? Infinity : (ratings.velocity ?? Infinity));
  const output = requested * reduction;
  if (!Number.isFinite(output)) throw new RangeError('invalid transmission output');
  return { output, install: () => setJointMotor(world, handle, requested, cap) };
}
