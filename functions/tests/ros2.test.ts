import { expect, it } from 'bun:test';
import {
  addBody,
  checksum,
  createWorld,
  encodeRos2Mcap,
  ros2Clock,
  ros2DepthImage,
  ros2Imu,
  ros2JointState,
  ros2Lidar,
  ros2MagneticField,
  ros2NavSatFix,
  ros2Odometry,
  ros2Radar,
  ros2Transforms,
  ros2Twist,
  readRos2Twist,
  type ColliderHandle,
  type Ros2Message,
} from '../src/index';
import fixtures from './fixtures/ros2-jazzy.json';

const time = 123.125;
const linear = [1, 2, 3],
  angular = [4, 5, 6];
function check(key: keyof typeof fixtures, msg: Ros2Message) {
  expect(msg.stamp).toBe(123125000000n);
  expect(Buffer.from(msg.data).toString('base64')).toBe(fixtures[key]);
}

it('matches independent ROS 2 Jazzy clock, IMU, navigation, magnetic and joint-state CDR', () => {
  check('clock', ros2Clock(time));
  check(
    'imu',
    ros2Imu('imu0', { time, interval: 0.125, gyroscope: linear, accelerometer: angular })
  );
  check('magnetic', ros2MagneticField('mag', { time, magneticField: linear }));
  check('fix', ros2NavSatFix('gnss', { time, latitude: 51.5, longitude: -0.125, altitude: 31 }));
  check(
    'joints',
    ros2JointState('base', { time, names: ['α', 'knee'], position: [1, 2], effort: [-1, 3] })
  );
  expect(ros2Clock(1.9999999998).stamp).toBe(2000000000n);
});

it('preserves organized range returns and encodes misses as NaN in ROS images and point clouds', () => {
  const w = createWorld({ dims: 3 });
  const body = addBody(w, { type: 'static' });
  const hit = {
    body,
    collider: 1 as ColliderHandle,
    range: 3,
    point: [1, 2, 2],
    normal: [0, 0, -1],
  };
  const radar = { ...hit, relativeVelocity: [0, 0, -6], radialVelocity: -4, dopplerHz: 20 };
  const header = { time, width: 2, height: 1 };
  check('lidar', ros2Lidar('base', { ...header, returns: [hit, undefined] }));
  check('radar', ros2Radar('base', { ...header, returns: [radar, undefined] }));
  check(
    'depth',
    ros2DepthImage('optical', {
      ...header,
      depth: Float64Array.of(1, Infinity),
      colliders: Float64Array.of(1, -1),
    })
  );
  expect(() => ros2Lidar('base', { ...header, returns: [hit] })).toThrow();
  expect(() =>
    ros2Lidar('base', { ...header, returns: [{ ...hit, point: [1e50, 0, 0] }, undefined] })
  ).toThrow();
});

it('matches Jazzy TF and odometry and expresses twist in the child frame without mutating the world', () => {
  const w = createWorld({ dims: 3 });
  w.time = time;
  const body = addBody(w, {
    type: 'dynamic',
    position: linear,
    linearVelocity: linear,
    angularVelocity: angular,
  });
  const link = { parent: 'map', child: 'base', body };
  const saved = checksum(w);
  check('tf', ros2Transforms(w, [link]));
  check('odom', ros2Odometry(w, link));
  expect(checksum(w)).toBe(saved);
  const other = addBody(w, {
    type: 'dynamic',
    rotation: [1, 0, 0, 1],
    linearVelocity: [2, 0, 0],
    angularVelocity: [0, 1, 0],
  });
  const data = ros2Odometry(w, { ...link, body: other }).data;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  // Twist followed by a fixed 36-entry covariance matrix.
  const offset = data.length - 42 * 8;
  [0, -2, 0, 1, 0, 0].forEach((x, k) =>
    expect(view.getFloat64(offset + 8 * k, true)).toBeCloseTo(x, 12)
  );
  expect(() => ros2Transforms(w, [link, link])).toThrow();
});

it('accepts either endianness for Twist and rejects malformed and non-finite commands', () => {
  check('twist', ros2Twist(time, linear, angular));
  for (const text of [fixtures.twist, fixtures.twistBigEndian]) {
    const bytes = Buffer.from(text, 'base64');
    expect(readRos2Twist(bytes)).toEqual({ linear, angular });
    expect(() => readRos2Twist(bytes.subarray(1))).toThrow();
    bytes.fill(255, 4, 12);
    expect(() => readRos2Twist(bytes)).toThrow('non-finite');
  }
  expect(() => ros2Twist(0, [1], [0])).toThrow();
});

it('writes self-contained MCAP with shared schemas, channel sequences and publication vs receipt time', () => {
  const message = ros2Clock(time);
  const bytes = encodeRos2Mcap([
    { topic: '/clock', message },
    { topic: '/clock', message, received: time + 0.125 },
    { topic: '/sim/time', message },
  ]);
  const view = new DataView(bytes.buffer);
  const magic = [0x89, 77, 67, 65, 80, 48, 13, 10];
  expect([...bytes.slice(0, 8)]).toEqual(magic);
  expect([...bytes.slice(-8)]).toEqual(magic);
  let p = 8;
  const ops: number[] = [],
    logs: bigint[] = [],
    sequences: number[] = [];
  while (p < bytes.length - 8) {
    const op = bytes[p]!;
    ops.push(op);
    const n = Number(view.getBigUint64(p + 1, true));
    p += 9;
    if (op === 5) {
      sequences.push(view.getUint32(p + 2, true));
      logs.push(view.getBigUint64(p + 6, true));
      expect(view.getBigUint64(p + 14, true)).toBe(message.stamp);
      expect([...bytes.subarray(p + 22, p + n)]).toEqual([...message.data]);
    }
    p += n;
  }
  expect(ops).toEqual([1, 3, 4, 5, 5, 4, 5, 15, 2]);
  expect(p).toBe(bytes.length - 8);
  expect(logs).toEqual([message.stamp, message.stamp + 125000000n, message.stamp]);
  expect(sequences).toEqual([0, 1, 0]);
  expect(new TextDecoder().decode(bytes)).toContain('MSG: builtin_interfaces/Time');
});

it('rejects invalid timestamps, frames, samples and ambiguous channels', () => {
  const message = ros2Clock(time),
    topic = '/clock';
  expect(() => ros2Clock(-1)).toThrow();
  expect(() => ros2Clock(2147483648)).toThrow();
  expect(() => ros2NavSatFix('gps', { time, latitude: 91, longitude: 0, altitude: 0 })).toThrow();
  expect(() => ros2JointState('/bad', { time, names: [] })).toThrow();
  expect(() => ros2JointState('base', { time, names: ['joint'], position: [] })).toThrow();
  expect(() => encodeRos2Mcap([{ topic: 'bad', message }])).toThrow();
  expect(() => encodeRos2Mcap([{ topic, message, received: time - 0.1 }])).toThrow();
  expect(() =>
    encodeRos2Mcap([
      { topic, message },
      { topic, message: ros2Twist(time, linear, angular) },
    ])
  ).toThrow();
});
