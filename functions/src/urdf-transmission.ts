/** One independent actuator and joint, using ROS Control's signed reduction. */
import { getJointCoordinate } from './joints/joints';
import { getUrdfTransmissionState } from './urdf-coupled';
import type { UrdfRobot } from './urdf';
import { driveUrdfMotor, type UrdfMotorCommand } from './urdf-motor';
import { rejectUnknownKeys, requireRecord } from './world/validate';

/** Named mapping between an actuator and a robot joint. */
export interface UrdfTransmission {
  readonly name: string;
  readonly joint: string;
  readonly actuator: string;
  readonly reduction: number;
  readonly offset: number;
  readonly jointInterfaces: readonly string[];
  readonly actuatorInterfaces: readonly string[];
}

/** Position, speed and effort on one side of a transmission. */
export interface TransmissionState {
  readonly position: number;
  readonly speed: number;
  readonly effort: number;
}

function check(value: number): number {
  if (!Number.isFinite(value)) throw new RangeError('invalid transmission value');
  return value;
}

type Ratio = Pick<UrdfTransmission, 'reduction' | 'offset'>;

function validate(n: number, offset: number, state: TransmissionState) {
  if (!check(n)) throw new RangeError('zero transmission reduction');
  check(offset);
  check(state.effort);
  check(state.position);
  check(state.speed);
}

/** Transform a measured or commanded position, speed and effort while preserving shaft power. */
export function transmissionToJoint(
  { reduction: n, offset }: Ratio,
  state: TransmissionState
): TransmissionState {
  validate(n, offset, state);
  return {
    position: check(state.position / n + offset),
    speed: check(state.speed / n),
    effort: check(state.effort * n),
  };
}

/** Convert joint position, speed and effort to actuator units. */
export function transmissionToActuator(
  { reduction: n, offset }: Ratio,
  state: TransmissionState
): TransmissionState {
  validate(n, offset, state);
  return {
    position: check((state.position - offset) * n),
    speed: check(state.speed * n),
    effort: check(state.effort / n),
  };
}

function pairedActuator(robot: UrdfRobot, actuator: string) {
  for (const tx of robot.coupledTransmissions?.values() ?? []) {
    const index = tx.actuators.indexOf(actuator);
    if (index >= 0) return { tx, index };
  }
  return undefined;
}

function transmission(robot: UrdfRobot, actuator: string) {
  const tx = robot.transmissions.get(actuator);
  if (!tx && pairedActuator(robot, actuator))
    throw new RangeError('paired actuators require commandUrdfTransmission');
  if (!tx) throw new RangeError('unknown URDF actuator ' + actuator);
  return tx;
}

/** Read the position and speed of the named actuator. */
export function getUrdfActuatorCoordinate(robot: UrdfRobot, actuator: string) {
  const paired = pairedActuator(robot, actuator);
  if (paired) {
    const { position, speed } = getUrdfTransmissionState(robot, paired.tx.name).actuators[
      paired.index
    ]!;
    return { position, speed };
  }
  const tx = transmission(robot, actuator);
  const handle = robot.joints.get(tx.joint);
  if (handle === undefined) throw new RangeError('missing URDF transmission joint');
  const state = getJointCoordinate(robot.world, handle);
  const { position, speed } = transmissionToActuator(tx, { ...state, effort: 0 });
  return { position, speed };
}

/** Command in actuator units. Returns the limited actuator effort, or speed for
 * both speed and position requests. Omit the command to release the joint motor. */
export function commandUrdfActuator(
  robot: UrdfRobot,
  actuator: string,
  command?: UrdfMotorCommand
) {
  const tx = transmission(robot, actuator);
  if (command === undefined) return driveUrdfMotor(robot, tx.joint, undefined, tx.reduction);
  requireRecord('URDF actuator', command);
  const { target, mode, maxEffort } = command;
  rejectUnknownKeys(
    'URDF actuator',
    command,
    new Set(['mode', 'target', 'maxEffort', ...(mode === 'position' ? ['dt'] : [])])
  );
  if (mode !== 'effort' && mode !== 'position' && mode !== 'speed')
    throw new TypeError('invalid actuator mode');
  const n = tx.reduction;
  check(target);
  const request =
    mode === 'position'
      ? check(target / n + tx.offset)
      : mode === 'speed'
        ? check(target / n)
        : check(target * n);
  if (maxEffort !== undefined && !(Number.isFinite(maxEffort) && maxEffort >= 0))
    throw new RangeError('invalid actuator effort limit');
  return driveUrdfMotor(
    robot,
    tx.joint,
    {
      ...command,
      target: request,
      ...(maxEffort !== undefined && { maxEffort: check(maxEffort * Math.abs(n)) }),
    },
    n
  );
}
