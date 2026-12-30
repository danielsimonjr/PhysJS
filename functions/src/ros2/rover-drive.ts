import { PendingLoads } from '../dynamics/pending-loads';
import { getJointCoordinate, getJoint } from '../joints/joints';
import type { UrdfRobot } from '../urdf';
import { prepareUrdfMotor, type UrdfMotorCommand } from '../urdf-motor';
import { readRos2RassorDriver, readRos2ViperControl } from './rover';

/** Joint order is left front, right front, left rear, right rear. Drums and arms use front, rear. */
export interface Ros2RassorJoints {
  readonly wheels: readonly string[];
  readonly drums: readonly string[];
  readonly arms: readonly string[];
}

/** Positive wheel speeds are forward. Native Viper shaft speeds have the opposite sign. */
export interface Ros2ViperJoints {
  readonly wheels: readonly string[];
  readonly steering: readonly string[];
  readonly lifts: readonly string[];
}

export interface Ros2ViperState {
  readonly steering: readonly number[];
  readonly lifting: number;
  readonly stallTorque: readonly number[];
  readonly noLoadSpeed: readonly number[];
}

function four(values: readonly number[]) {
  if (values.length !== 4 || ![...values].every(Number.isFinite))
    throw new RangeError('expected four finite wheel values');
  return [...values];
}

/** Apply one command to a copy of the prior settings. Omit bytes to hold the last command. */
export function ros2ViperState(previous?: Ros2ViperState, bytes?: Uint8Array): Ros2ViperState {
  const steering = previous ? four(previous.steering) : [0, 0, 0, 0];
  const stallTorque = previous ? four(previous.stallTorque) : [300, 300, 300, 300];
  const noLoadSpeed = previous ? four(previous.noLoadSpeed) : [Math.PI, Math.PI, Math.PI, Math.PI];
  let lifting = previous ? previous.lifting : 0;
  if (bytes) {
    const command = readRos2ViperControl(bytes);
    for (const { wheelId, angle } of command.steering) {
      const position = Math.max(-Math.PI / 6, Math.min(Math.PI / 6, angle));
      if (wheelId === 4) steering.fill(position);
      else steering[wheelId] = position;
    }
    lifting = command.lifting;
    stallTorque[command.stallTorque.wheelId] = command.stallTorque.torque;
    noLoadSpeed[command.noLoadSpeed.wheelId] = command.noLoadSpeed.speed;
  }
  if (
    !Number.isFinite(lifting) ||
    steering.some((x) => Math.abs(x) > Math.PI / 6) ||
    stallTorque.some((x) => x < 0) ||
    noLoadSpeed.some((x) => x <= 0)
  )
    throw new RangeError('invalid Viper motor state');
  return { steering, lifting, stallTorque, noLoadSpeed };
}

/** Wheel torques in N m at the given forward speeds (rad/s). */
export function ros2ViperTorques(state: Ros2ViperState, speeds: readonly number[]) {
  const { stallTorque, noLoadSpeed } = ros2ViperState(state);
  return four(speeds).map((speed, i) => {
    const top = noLoadSpeed[i]!;
    return speed >= top
      ? 0
      : speed <= 0
        ? stallTorque[i]!
        : stallTorque[i]! * ((top - speed) / top);
  });
}

function motors(robot: UrdfRobot) {
  const loads = new PendingLoads(robot.world);
  const plans: ReturnType<typeof prepareUrdfMotor>[] = [];
  const names = new Set<string>();
  function get(name: string) {
    const handle = robot.joints.get(name);
    if (handle === undefined || getJoint(robot.world, handle)?.type !== 'hinge')
      throw new RangeError('expected URDF rover hinge');
    return handle;
  }
  return {
    speed(name: string) {
      return getJointCoordinate(robot.world, get(name)).speed;
    },
    add(name: string, command: UrdfMotorCommand) {
      get(name);
      if (names.has(name)) throw new RangeError('duplicate rover joint');
      names.add(name);
      plans.push(prepareUrdfMotor(robot, name, command, 1, loads));
    },
    commit() {
      for (const plan of plans) plan.install();
      loads.commit();
    },
  };
}

/** Apply only the addressed speed settings. Untouched joints keep their previous targets. */
export function applyRos2RassorDriver(
  robot: UrdfRobot,
  joints: Ros2RassorJoints,
  data: Uint8Array
) {
  const speeds = readRos2RassorDriver(data);
  const batch = motors(robot);
  for (const key of ['wheels', 'drums', 'arms'] as const) {
    if (joints[key].length !== (key === 'wheels' ? 4 : 2))
      throw new RangeError('invalid Rassor joint count');
    for (const entry of speeds[key])
      batch.add(joints[key][entry.id]!, { mode: 'speed', target: entry.speed });
  }
  batch.commit();
}

/** Apply once before each rigid step. URDF limits can reduce requested efforts and speeds. */
export function applyRos2ViperDriver(
  robot: UrdfRobot,
  joints: Ros2ViperJoints,
  state: Ros2ViperState,
  dt: number
) {
  const batch = motors(robot);
  if (joints.steering.length !== 4 || joints.lifts.length !== 4 || joints.wheels.length !== 4)
    throw new RangeError('invalid Viper joint count');
  const torques = ros2ViperTorques(
    state,
    Array.from(joints.wheels, (name) => batch.speed(name))
  );
  for (let i = 0; i < 4; i++) {
    batch.add(joints.wheels[i]!, { mode: 'effort', target: torques[i]! });
    batch.add(joints.steering[i]!, { mode: 'position', target: state.steering[i]!, dt });
    batch.add(joints.lifts[i]!, { mode: 'position', target: state.lifting, dt });
  }
  batch.commit();
}
