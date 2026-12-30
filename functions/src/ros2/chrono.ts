import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import type { HydraulicMotion, HydraulicState } from '../hydraulics';
import type { VehicleInput } from '../vehicle';
import { bodyPose, directionToLocal } from '../collision/pose';
import { getLinearVelocity, getAngularVelocity } from '../world/bodies';
import { encode, stamped, vector, writePose } from './encoding';
import type { Writer } from './writer';
import { cdr } from './services';

/** The two acceleration vectors at the centre of mass, in world axes. */
export interface Ros2BodyAcceleration {
  readonly linear: readonly number[];
  readonly angular: readonly number[];
}

/**
 * Chrono 10 ChROSBodyHandler conventions. Pose and linear quantities use world axes.
 * Angular quantities use body axes. Acceleration includes gravity for a body in free fall.
 */
export function ros2BodyState(
  world: World,
  body: BodyHandle,
  name: string,
  acceleration: Ros2BodyAcceleration
) {
  if (world.dims !== 3) throw new TypeError('expected a 3D body');
  const p = bodyPose(world, body);
  const pose = (w: Writer) => writePose(w, p);
  const twist = (w: Writer) => {
    vector(w, getLinearVelocity(world, body));
    vector(w, directionToLocal(p, getAngularVelocity(world, body)));
  };
  const accel = (w: Writer) => {
    vector(w, acceleration.linear);
    if (acceleration.angular.length !== 3)
      throw new RangeError('expected three angular components');
    vector(w, directionToLocal(p, acceleration.angular));
  };
  return {
    pose: stamped('geometry_msgs/msg/PoseStamped', name, world.time, pose),
    twist: stamped('geometry_msgs/msg/TwistStamped', name, world.time, twist),
    accel: stamped('geometry_msgs/msg/AccelStamped', name, world.time, accel),
    body: stamped('chrono_ros_interfaces/msg/Body', name, world.time, (w) => {
      pose(w);
      twist(w);
      accel(w);
    }),
  };
}

function array(time: number, label: string, values: readonly number[]) {
  return encode('std_msgs/msg/Float64MultiArray', time, (w) => {
    w.u32(1);
    w.text(label);
    w.u32(values.length);
    w.u32(values.length);
    w.u32(0);
    w.u32(values.length);
    for (const x of values) w.f64(x);
  });
}

/** ChROSActuatorStateHandler fields, in N, normalized spool, Pa, Pa and normalized command. */
export function ros2ActuatorState(
  time: number,
  state: HydraulicState,
  force: number,
  command: number
) {
  return array(time, 'actuator_state', [
    force,
    state.spool,
    state.pressures[0]!,
    state.pressures[1]!,
    command,
  ]);
}

/** ChROSCraneStateHandler extension in metres and rate in m/s. */
export function ros2CraneState(time: number, motion: Pick<HydraulicMotion, 'stroke' | 'speed'>) {
  return array(time, 'crane_state', [motion.stroke, motion.speed]);
}

export interface Ros2DriverInputs {
  readonly steering: number;
  readonly throttle: number;
  readonly braking: number;
  readonly clutch: number;
}

function controls(input: Ros2DriverInputs) {
  const values = [input.steering, input.throttle, input.braking, input.clutch];
  if (values.some((x, i) => !Number.isFinite(x) || x > 1 || x < (i === 0 ? -1 : 0)))
    throw new RangeError('invalid ROS driver input');
  return values;
}

/** chrono_ros_interfaces/DriverInputs also permits an empty header frame ID. */
export function ros2DriverInputs(time: number, input: Ros2DriverInputs, frameId = '') {
  return encode('chrono_ros_interfaces/msg/DriverInputs', time, (w, stamp) => {
    stamp();
    w.text(frameId);
    for (const x of controls(input)) w.f64(x);
  });
}

/** Read a Chrono vehicle command with its signed ROS stamp, in nanoseconds. */
export function readRos2DriverInputs(data: Uint8Array) {
  cdr(data);
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const le = data[1] === 1;
  if (data.length < 17 || data[2] !== 0 || data[3] !== 0)
    throw new TypeError('invalid driver header');
  const nsec = view.getUint32(8, le);
  const n = view.getUint32(12, le);
  const start = 4 + 8 * Math.ceil((12 + n) / 8);
  if (
    nsec >= 1e9 ||
    !n ||
    data.length !== start + 32 ||
    data[15 + n] !== 0 ||
    data.subarray(16, 15 + n).includes(0)
  )
    throw new TypeError('invalid driver data');
  const frameId = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
    data.subarray(16, 15 + n)
  );
  const input = {
    steering: view.getFloat64(start, le),
    throttle: view.getFloat64(start + 8, le),
    braking: view.getFloat64(start + 16, le),
    clutch: view.getFloat64(start + 24, le),
  };
  controls(input);
  return { frameId, stamp: BigInt(view.getInt32(4, le)) * 1000000000n + BigInt(nsec), ...input };
}

/** Chrono 10's ROS driver handler reads steering, throttle and braking. The application selects the gear. */
export function ros2VehicleInput(
  data: Uint8Array,
  gear: VehicleInput['gear'],
  clutch: 'omit' | 'engagement' | 'pedal' = 'omit'
): VehicleInput {
  const input = readRos2DriverInputs(data);
  if (clutch !== 'omit' && clutch !== 'engagement' && clutch !== 'pedal')
    throw new TypeError('invalid clutch convention');
  return {
    steering: input.steering,
    throttle: input.throttle,
    brake: input.braking,
    gear,
    ...(clutch !== 'omit' && { clutch: clutch === 'pedal' ? 1 - input.clutch : input.clutch }),
  };
}
