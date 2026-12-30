import type { SensorPacket } from '../acquisition';
import {
  ros2DepthImage,
  ros2Imu,
  ros2Lidar,
  ros2MagneticField,
  ros2NavSatFix,
  ros2Radar,
  type Ros2Message,
  type Ros2Type,
} from './messages';
import { Writer } from './writer';

const definitions: Record<string, string> = {
  'builtin_interfaces/Time': 'int32 sec\nuint32 nanosec',
  'std_msgs/Header': 'builtin_interfaces/Time stamp\nstring frame_id',
  'geometry_msgs/Point': 'float64 x\nfloat64 y\nfloat64 z',
  'geometry_msgs/Vector3': 'float64 x\nfloat64 y\nfloat64 z',
  'geometry_msgs/Quaternion': 'float64 x\nfloat64 y\nfloat64 z\nfloat64 w',
  'geometry_msgs/Transform': 'geometry_msgs/Vector3 translation\ngeometry_msgs/Quaternion rotation',
  'geometry_msgs/TransformStamped':
    'std_msgs/Header header\nstring child_frame_id\ngeometry_msgs/Transform transform',
  'geometry_msgs/Pose': 'geometry_msgs/Point position\ngeometry_msgs/Quaternion orientation',
  'geometry_msgs/PoseWithCovariance': 'geometry_msgs/Pose pose\nfloat64[36] covariance',
  'geometry_msgs/Twist': 'geometry_msgs/Vector3 linear\ngeometry_msgs/Vector3 angular',
  'geometry_msgs/Accel': 'geometry_msgs/Vector3 linear\ngeometry_msgs/Vector3 angular',
  'geometry_msgs/PoseStamped': 'std_msgs/Header header\ngeometry_msgs/Pose pose',
  'geometry_msgs/TwistStamped': 'std_msgs/Header header\ngeometry_msgs/Twist twist',
  'geometry_msgs/AccelStamped': 'std_msgs/Header header\ngeometry_msgs/Accel accel',
  'chrono_ros_interfaces/Viper':
    'geometry_msgs/Pose pose\ngeometry_msgs/Twist twist\ngeometry_msgs/Accel accel',
  'chrono_ros_interfaces/Rassor':
    'geometry_msgs/Pose pose\ngeometry_msgs/Twist twist\ngeometry_msgs/Accel accel',
  'chrono_ros_interfaces/ViperSteeringCommand': 'float64 angle\nuint8 wheel_id',
  'chrono_ros_interfaces/ViperMotorStallTorque': 'float64 torque\nuint8 wheel_id',
  'chrono_ros_interfaces/ViperMotorNoLoadSpeed': 'float64 speed\nuint8 wheel_id',
  'chrono_ros_interfaces/ViperDriver':
    'chrono_ros_interfaces/ViperSteeringCommand[<=4] steering_list\nfloat64 lifting',
  'chrono_ros_interfaces/ViperDCMotorControl':
    'chrono_ros_interfaces/ViperDriver driver_commands\nchrono_ros_interfaces/ViperMotorStallTorque stall_torque\nchrono_ros_interfaces/ViperMotorNoLoadSpeed no_load_speed',
  'chrono_ros_interfaces/RassorSpeedDriverWheel': 'float64 speed\nuint8 wheel_id',
  'chrono_ros_interfaces/RassorSpeedDriverDrum': 'float64 speed\nuint8 drum_id',
  'chrono_ros_interfaces/RassorSpeedDriverArm': 'float64 speed\nuint8 drum_id',
  'chrono_ros_interfaces/RassorDriver':
    'chrono_ros_interfaces/RassorSpeedDriverWheel[<=4] wheel_speed_list\nchrono_ros_interfaces/RassorSpeedDriverDrum[<=2] drum_speed_list\nchrono_ros_interfaces/RassorSpeedDriverArm[<=2] arm_speed_list',
  'chrono_ros_interfaces/Body':
    'std_msgs/Header header\ngeometry_msgs/Pose pose\ngeometry_msgs/Twist twist\ngeometry_msgs/Accel accel',
  'chrono_ros_interfaces/DriverInputs':
    'std_msgs/Header header\nfloat64 steering\nfloat64 throttle\nfloat64 braking\nfloat64 clutch',
  'std_msgs/MultiArrayDimension': 'string label\nuint32 size\nuint32 stride',
  'std_msgs/MultiArrayLayout': 'std_msgs/MultiArrayDimension[] dim\nuint32 data_offset',
  'std_msgs/Float64MultiArray': 'std_msgs/MultiArrayLayout layout\nfloat64[] data',
  'geometry_msgs/TwistWithCovariance': 'geometry_msgs/Twist twist\nfloat64[36] covariance',
  'tf2_msgs/TFMessage': 'geometry_msgs/TransformStamped[] transforms',
  'nav_msgs/Odometry':
    'std_msgs/Header header\nstring child_frame_id\ngeometry_msgs/PoseWithCovariance pose\ngeometry_msgs/TwistWithCovariance twist',
  'rosgraph_msgs/Clock': 'builtin_interfaces/Time clock',
  'sensor_msgs/Imu':
    'std_msgs/Header header\ngeometry_msgs/Quaternion orientation\nfloat64[9] orientation_covariance\ngeometry_msgs/Vector3 angular_velocity\nfloat64[9] angular_velocity_covariance\ngeometry_msgs/Vector3 linear_acceleration\nfloat64[9] linear_acceleration_covariance',
  'sensor_msgs/MagneticField':
    'std_msgs/Header header\ngeometry_msgs/Vector3 magnetic_field\nfloat64[9] magnetic_field_covariance',
  'sensor_msgs/NavSatStatus':
    'int8 STATUS_NO_FIX=-1\nint8 STATUS_FIX=0\nint8 STATUS_SBAS_FIX=1\nint8 STATUS_GBAS_FIX=2\nuint16 SERVICE_GPS=1\nuint16 SERVICE_GLONASS=2\nuint16 SERVICE_COMPASS=4\nuint16 SERVICE_GALILEO=8\nint8 status\nuint16 service',
  'sensor_msgs/NavSatFix':
    'uint8 COVARIANCE_TYPE_UNKNOWN=0\nuint8 COVARIANCE_TYPE_APPROXIMATED=1\nuint8 COVARIANCE_TYPE_DIAGONAL_KNOWN=2\nuint8 COVARIANCE_TYPE_KNOWN=3\nstd_msgs/Header header\nsensor_msgs/NavSatStatus status\nfloat64 latitude\nfloat64 longitude\nfloat64 altitude\nfloat64[9] position_covariance\nuint8 position_covariance_type',
  'sensor_msgs/PointField':
    'uint8 INT8=1\nuint8 UINT8=2\nuint8 INT16=3\nuint8 UINT16=4\nuint8 INT32=5\nuint8 UINT32=6\nuint8 FLOAT32=7\nuint8 FLOAT64=8\nstring name\nuint32 offset\nuint8 datatype\nuint32 count',
  'sensor_msgs/PointCloud2':
    'std_msgs/Header header\nuint32 height\nuint32 width\nsensor_msgs/PointField[] fields\nbool is_bigendian\nuint32 point_step\nuint32 row_step\nuint8[] data\nbool is_dense',
  'sensor_msgs/Image':
    'std_msgs/Header header\nuint32 height\nuint32 width\nstring encoding\nuint8 is_bigendian\nuint32 step\nuint8[] data',
  'sensor_msgs/JointState':
    'std_msgs/Header header\nstring[] name\nfloat64[] position\nfloat64[] velocity\nfloat64[] effort',
};

/** ROS message definition with transitive field definitions for a self-contained MCAP schema. */
export function ros2Definition(type: Ros2Type) {
  const root = type.replace('/msg/', '/');
  if (!Object.hasOwn(definitions, root)) throw new RangeError('unsupported ROS 2 type');
  const seen = new Set([root]);
  let result = definitions[root] + '\n';
  for (const name of seen)
    for (const field of definitions[name]!.split('\n')) {
      const inner = field.split(' ', 1)[0]!.split('[', 1)[0]!;
      if (!inner.includes('/') || seen.has(inner)) continue;
      seen.add(inner);
      result += '='.repeat(80) + '\nMSG: ' + inner + '\n' + definitions[inner] + '\n';
    }
  return result;
}

export function validateRos2Topic(topic: string) {
  if (typeof topic !== 'string' || !/^\/(?:[A-Za-z_]\w*\/)*[A-Za-z_]\w*$/.test(topic))
    throw new RangeError('expected fully qualified ROS topic');
}

/** ROS 2 message record for an MCAP stream. */
export interface Ros2Record {
  readonly topic: string;
  readonly message: Ros2Message;
  /** Time of receipt, seconds. Omit to use the acquisition stamp. */
  readonly received?: number;
}

function encodeSample(packet: SensorPacket, frameId: string): Ros2Message {
  switch (packet.type) {
    case 'imu':
      return ros2Imu(frameId, packet.sample);
    case 'gnss':
      return ros2NavSatFix(frameId, packet.sample);
    case 'magnetometer':
      return ros2MagneticField(frameId, packet.sample);
    case 'depth':
      return ros2DepthImage(frameId, packet.sample);
    case 'lidar':
      return ros2Lidar(frameId, packet.sample);
    case 'radar':
      return ros2Radar(frameId, packet.sample);
  }
}

/** Preserve capture and delivery times even when the application drains packets in batches. */
export function ros2SensorRecord(packet: SensorPacket, topic: string, frameId: string): Ros2Record {
  return { topic, message: encodeSample(packet, frameId), received: packet.availableTime };
}

const magic = new Uint8Array([0x89, 0x4d, 0x43, 0x41, 0x50, 0x30, 0x0d, 0x0a]);

function* record(opcode: number, write: (w: Writer) => void) {
  const w = new Writer();
  write(w);
  const payload = w.finish();
  const header = new Writer();
  header.byte(opcode);
  header.u64(BigInt(payload.byteLength));
  yield header.finish();
  yield payload;
}

/** Stream a ROS 2 MCAP file with inline schemas. Consume to completion to write the footer. */
export function* streamRos2Mcap(records: Iterable<Ros2Record>): Generator<Uint8Array> {
  yield magic.slice();
  yield* record(1, (w) => {
    w.text('ros2');
    w.text('PhysJS');
  });
  const schemas = new Map<Ros2Type, number>();
  const channels = new Map<string, { id: number; type: Ros2Type; seq: number }>();
  for (const { topic, message, received } of records) {
    validateRos2Topic(topic);
    const { type, stamp, data } = message;
    if (
      stamp < 0n ||
      stamp > 0xffffffffffffffffn ||
      data.byteLength < 4 ||
      data[0] !== 0 ||
      data[1] !== 1
    )
      throw new RangeError('invalid ROS stamp or CDR encoding');
    let schema = schemas.get(type);
    if (!schema) {
      schema = schemas.size + 1;
      schemas.set(type, schema);
      yield* record(3, (w) => {
        w.u16(schema!);
        w.text(type);
        w.text('ros2msg');
        w.text(ros2Definition(type));
      });
    }
    let channel = channels.get(topic);
    if (!channel) {
      const id = channels.size + 1;
      if (id > 65535) throw new RangeError('too many MCAP topics');
      channel = { id, type, seq: 0 };
      channels.set(topic, channel);
      yield* record(4, (w) => {
        w.u16(id);
        w.u16(schema);
        w.text(topic);
        w.text('cdr');
        w.u32(0);
      });
    }
    if (channel.type !== type) throw new RangeError('inconsistent ROS type for topic ' + topic);
    let logTime = stamp;
    if (received !== undefined) {
      if (!Number.isFinite(received) || received < 0 || received >= 0x80000000)
        throw new RangeError('invalid receipt time');
      const sec = Math.floor(received);
      logTime = BigInt(sec) * 1000000000n + BigInt(Math.round((received - sec) * 1e9));
      if (logTime < stamp) throw new RangeError('receipt precedes acquisition');
    }
    yield* record(5, (w) => {
      w.u16(channel.id);
      w.u32(channel.seq++);
      w.u64(logTime);
      w.u64(stamp);
      w.raw(data);
    });
  }
  yield* record(0x0f, (w) => w.u32(0));
  yield* record(2, (w) => {
    w.u64(0n);
    w.u64(0n);
    w.u32(0);
  });
  yield magic.slice();
}

/** ROS 2 profile, uncompressed unchunked MCAP with inline schemas, no optional indexes or CRC. */
export function encodeRos2Mcap(records: Iterable<Ros2Record>): Uint8Array {
  const file = new Writer();
  for (const bytes of streamRos2Mcap(records)) file.raw(bytes);
  return file.finish();
}
