import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import type { DepthFrame, ImuSample, LidarReturn, RadarReturn, ScanFrame } from '../instruments';
import { bodyPose, directionToLocal } from '../collision/pose';
import { getLinearVelocity, getAngularVelocity } from '../world/bodies';
import { Writer } from './writer';

/** Supported ROS 2 message type. */
export type Ros2Type =
  | 'rosgraph_msgs/msg/Clock'
  | 'geometry_msgs/msg/Twist'
  | 'tf2_msgs/msg/TFMessage'
  | 'nav_msgs/msg/Odometry'
  | 'sensor_msgs/msg/Imu'
  | 'sensor_msgs/msg/MagneticField'
  | 'sensor_msgs/msg/NavSatFix'
  | 'sensor_msgs/msg/Image'
  | 'sensor_msgs/msg/PointCloud2'
  | 'sensor_msgs/msg/JointState';

/** ROS 2 message and its type information. */
export interface Ros2Message {
  readonly type: Ros2Type;
  /** Acquisition time in nanoseconds, relative to the simulation epoch. */
  readonly stamp: bigint;
  /** Encapsulated XCDR1 payload. */
  readonly data: Uint8Array;
}

function encode(
  type: Ros2Type,
  time: number,
  write: (w: Writer, stamp: () => void) => void
): Ros2Message {
  if (!Number.isFinite(time) || time < 0) throw new RangeError('invalid ROS time');
  let seconds = Math.floor(time);
  let nanoseconds = Math.round((time - seconds) * 1e9);
  if (nanoseconds === 1e9) {
    seconds++;
    nanoseconds = 0;
  }
  if (seconds > 0x7fffffff) throw new RangeError('ROS seconds out of range');
  const w = new Writer(true);
  write(w, () => {
    w.u32(seconds);
    w.u32(nanoseconds);
  });
  return { type, stamp: BigInt(seconds) * 1000000000n + BigInt(nanoseconds), data: w.finish() };
}

function frame(w: Writer, name: string) {
  if (!name || name.startsWith('/') || /\s/.test(name))
    throw new RangeError('invalid ROS frame ID');
  w.text(name);
}
function stamped(type: Ros2Type, frameId: string, time: number, write: (w: Writer) => void) {
  return encode(type, time, (w, stamp) => {
    stamp();
    frame(w, frameId);
    write(w);
  });
}
function vector(w: Writer, values: ArrayLike<number>) {
  if (values.length !== 3) throw new RangeError('expected three ROS components');
  for (let i = 0; i < 3; i++) w.f64(values[i]!);
}
function zeros(w: Writer, n: number) {
  for (let i = 0; i < n; i++) w.f64(0);
}
function pixelCount(width: number, height: number) {
  const count = width * height;
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width < 1 ||
    height < 1 ||
    count > 4194304
  )
    throw new RangeError('invalid instrument resolution');
  return count;
}

/** Convert simulation time to a ROS 2 clock message. */
export function ros2Clock(time: number) {
  return encode('rosgraph_msgs/msg/Clock', time, (_, stamp) => stamp());
}

/** Unavailable orientation is signalled by orientation_covariance[0] = -1. */
export function ros2Imu(frameId: string, sample: ImuSample) {
  return stamped('sensor_msgs/msg/Imu', frameId, sample.time, (w) => {
    zeros(w, 3);
    w.f64(1);
    w.f64(-1);
    zeros(w, 8);
    vector(w, sample.gyroscope);
    zeros(w, 9);
    vector(w, sample.accelerometer);
    zeros(w, 9);
  });
}

/** Convert a magnetic field reading to a ROS 2 message. */
export function ros2MagneticField(
  frameId: string,
  sample: { readonly time: number; readonly magneticField: ArrayLike<number> }
) {
  return stamped('sensor_msgs/msg/MagneticField', frameId, sample.time, (w) => {
    vector(w, sample.magneticField);
    zeros(w, 9);
  });
}

/** WGS84 latitude and longitude in degrees, ellipsoid height in metres. */
export function ros2NavSatFix(
  frameId: string,
  sample: {
    readonly time: number;
    readonly latitude: number;
    readonly longitude: number;
    readonly altitude: number;
  }
) {
  return stamped('sensor_msgs/msg/NavSatFix', frameId, sample.time, (w) => {
    if (Math.abs(sample.latitude) > 90 || Math.abs(sample.longitude) > 180)
      throw new RangeError('invalid WGS84 coordinates');
    w.byte(0);
    w.u16(1); // STATUS_FIX, SERVICE_GPS
    w.f64(sample.latitude);
    w.f64(sample.longitude);
    w.f64(sample.altitude);
    zeros(w, 9);
    w.byte(0); // COVARIANCE_TYPE_UNKNOWN
  });
}

/** Depth in metres. Infinity in the source is encoded as a quiet NaN (REP 118). */
export function ros2DepthImage(frameId: string, image: DepthFrame) {
  return stamped('sensor_msgs/msg/Image', frameId, image.time, (w) => {
    const { width, height, depth } = image;
    const count = pixelCount(width, height);
    if (depth.length !== count) throw new RangeError('depth buffer length mismatch');
    w.u32(height);
    w.u32(width);
    w.text('32FC1');
    w.byte(0);
    w.u32(width * 4);
    const data = new DataView(new ArrayBuffer(4 * count));
    for (let i = 0; i < count; i++) {
      const d = depth[i]!;
      if (d !== Infinity && (d < 0 || !Number.isFinite(Math.fround(d))))
        throw new RangeError('invalid depth');
      data.setFloat32(i * 4, d === Infinity ? NaN : d, true);
    }
    w.bytes(new Uint8Array(data.buffer));
  });
}

function cloud(frameId: string, scan: ScanFrame<LidarReturn>, radar: boolean) {
  return stamped('sensor_msgs/msg/PointCloud2', frameId, scan.time, (w) => {
    const { width, height, returns } = scan;
    const count = pixelCount(width, height);
    if (returns.length !== count) throw new RangeError('return count mismatch');
    const fields = ['x', 'y', 'z', 'range'];
    if (radar) fields.push('radial_velocity', 'doppler_hz');
    const stride = fields.length * 4;
    w.u32(height);
    w.u32(width);
    w.u32(fields.length);
    fields.forEach((name, k) => {
      w.text(name);
      w.u32(k * 4);
      w.byte(7);
      w.u32(1);
    });
    w.byte(0);
    w.u32(stride);
    w.u32(width * stride);
    const data = new DataView(new ArrayBuffer(stride * count));
    let dense = true;
    for (let i = 0; i < count; i++) {
      const hit = returns[i];
      if (!hit) dense = false;
      if (hit && hit.point.length !== 3) throw new RangeError('invalid point');
      for (let k = 0; k < fields.length; k++) {
        const value = !hit
          ? NaN
          : k < 3
            ? hit.point[k]!
            : k === 3
              ? hit.range
              : k === 4
                ? (hit as RadarReturn).radialVelocity
                : (hit as RadarReturn).dopplerHz;
        if (hit && !Number.isFinite(Math.fround(value))) throw new RangeError('invalid return');
        data.setFloat32(i * stride + k * 4, value, true);
      }
    }
    w.bytes(new Uint8Array(data.buffer));
    w.byte(dense ? 1 : 0);
  });
}
/** Encode a lidar scan as a ROS 2 message. */
export function ros2Lidar(frameId: string, scan: ScanFrame<LidarReturn>) {
  return cloud(frameId, scan, false);
}
/** Encode radar returns as a ROS 2 message. */
export function ros2Radar(frameId: string, scan: ScanFrame<RadarReturn>) {
  return cloud(frameId, scan, true);
}

/** Transform between ROS 2 frames. */
export interface Ros2Transform {
  readonly parent: string;
  readonly child: string;
  readonly body: BodyHandle;
}
function pose(w: Writer, world: World, link: Ros2Transform) {
  if (world.dims !== 3 || link.child === link.parent)
    throw new RangeError('expected a 3D pose and two different frames');
  const p = bodyPose(world, link.body);
  vector(w, p.position);
  const [s, x, y, z] = p.rotation;
  for (const component of [x, y, z, s]) w.f64(component!);
  return p;
}

/** World-to-body poses, with each parent naming the PhysJS world frame. */
export function ros2Transforms(world: World, links: readonly Ros2Transform[]) {
  return encode('tf2_msgs/msg/TFMessage', world.time, (w, stamp) => {
    if (new Set(links.map((l) => l.child)).size !== links.length)
      throw new RangeError('duplicate child frame');
    w.u32(links.length);
    for (const link of links) {
      stamp();
      frame(w, link.parent);
      frame(w, link.child);
      pose(w, world, link);
    }
  });
}
/** Encode an odometry sample for ROS 2. */
export function ros2Odometry(world: World, link: Ros2Transform) {
  return stamped('nav_msgs/msg/Odometry', link.parent, world.time, (w) => {
    frame(w, link.child);
    const p = pose(w, world, link);
    zeros(w, 36);
    vector(w, directionToLocal(p, getLinearVelocity(world, link.body)));
    vector(w, directionToLocal(p, getAngularVelocity(world, link.body)));
    zeros(w, 36);
  });
}

/** Values of the joints at one sample time. */
export interface Ros2JointSample {
  readonly time: number;
  readonly names: readonly string[];
  readonly position?: ArrayLike<number>;
  readonly velocity?: ArrayLike<number>;
  readonly effort?: ArrayLike<number>;
}
/** Encode a set of joint readings for ROS 2. */
export function ros2JointState(frameId: string, sample: Ros2JointSample) {
  return stamped('sensor_msgs/msg/JointState', frameId, sample.time, (w) => {
    const { names } = sample;
    if (new Set(names).size !== names.length || names.some((x) => !x))
      throw new RangeError('expected distinct joint names');
    w.u32(names.length);
    for (const name of names) w.text(name);
    for (const values of [sample.position, sample.velocity, sample.effort]) {
      if (!values) {
        w.u32(0);
        continue;
      }
      if (values.length !== names.length) throw new RangeError('joint value count mismatch');
      w.u32(values.length);
      for (let i = 0; i < values.length; i++) w.f64(values[i]!);
    }
  });
}

/** Convert motion data to a ROS 2 twist message. */
export function ros2Twist(time: number, linear: ArrayLike<number>, angular: ArrayLike<number>) {
  return encode('geometry_msgs/msg/Twist', time, (w) => {
    vector(w, linear);
    vector(w, angular);
  });
}

/** Decode an encapsulated ROS 2 Twist from an application-owned transport. */
export function readRos2Twist(data: Uint8Array) {
  if (
    data.byteLength !== 52 ||
    data[0] !== 0 ||
    (data[1] !== 0 && data[1] !== 1) ||
    data[2] !== 0 ||
    data[3] !== 0
  )
    throw new RangeError('expected encapsulated XCDR1 Twist');
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const values = Array.from({ length: 6 }, (_, k) => view.getFloat64(4 + 8 * k, data[1] === 1));
  if (!values.every(Number.isFinite)) throw new RangeError('non-finite Twist');
  return { linear: values.slice(0, 3), angular: values.slice(3) };
}
