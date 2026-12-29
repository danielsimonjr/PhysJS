# ROS 2 messages and MCAP recordings

PhysJS encodes [ROS 2 common interfaces](https://github.com/ros2/common_interfaces/tree/jazzy) and writes the [ROS 2 profile of MCAP](https://mcap.dev/spec/registry). This lets a simulation feed a recording viewer or an application-owned ROS transport without linking the physics library to ROS or DDS.

Build the workspace and run the [recording example](../../examples/ros2-record.mjs).

```sh
bun run build
node examples/ros2-record.mjs /tmp/physjs.mcap
```

The file has two samples on each of 11 topics. Six synchronized instruments sample a moving chassis at 8 Hz, including an IMU with 5 ms latency. PhysJS provides the clock, transforms, odometry and sensor measurements. The example supplies the joint and command samples separately.

## Time and frames

Each encoder returns `{type, stamp, data}`. The type is a fully qualified ROS 2 interface name, for example `sensor_msgs/msg/Imu`. The stamp is a bigint in nanoseconds. The input time is nonnegative simulation time in seconds. It rounds to the nearest nanosecond within the signed 32-bit ROS seconds range. `data` contains a little-endian XCDR1 byte stream including the four-byte encapsulation header. A transport may provide its own framing outside these bytes.

Use distinct frame names without leading slashes. The adapter preserves instrument and world axes. The default world is Y-up, and ray instruments look along local +Z. Select frame transforms appropriate to the robot's [REP 103 conventions](https://www.ros.org/reps/rep-0103.html) before combining the data with other measurements. For a local navigation world where +X is east and −Z is north, the world vector (x, y, z) has east-north-up coordinates (x, −z, y). TF poses use translation in metres and quaternion components in ROS xyzw order. Odometry expresses velocities in the child frame, with pose relative to the named world frame. Each transform links a world frame directly to a body.

## Supported payloads

| Function | ROS 2 message | Measurement |
| --- | --- | --- |
| `ros2Clock` | rosgraph_msgs/Clock | Simulation time |
| `ros2Transforms` | tf2_msgs/TFMessage | World poses for a list of named links |
| `ros2Odometry` | nav_msgs/Odometry | Body pose and twist |
| `ros2JointState` | sensor_msgs/JointState | Distinct joint names with optional position, velocity and effort columns |
| `ros2Imu` | sensor_msgs/Imu | Specific force and angular velocity. The first orientation covariance entry is −1 to indicate unavailable orientation. |
| `ros2MagneticField` | sensor_msgs/MagneticField | Magnetic flux density in tesla |
| `ros2NavSatFix` | sensor_msgs/NavSatFix | Valid GPS fix in WGS84 degrees and ellipsoid metres, unknown covariance |
| `ros2DepthImage` | sensor_msgs/Image | 32FC1 optical depth in metres in top-left pixel order, NaN for a miss |
| `ros2Lidar` | sensor_msgs/PointCloud2 | Organized float32 x, y, z and range in metres |
| `ros2Radar` | sensor_msgs/PointCloud2 | Lidar fields plus radial_velocity in m/s and doppler_hz in Hz |
| `ros2Twist`, `readRos2Twist` | geometry_msgs/Twist | Linear velocity in m/s and angular velocity in rad/s. Reading accepts little- or big-endian XCDR1. |

A missed beam keeps its place in the cloud, fills its fields with NaN and clears the dense flag. Unknown sensor covariance and unused pose and twist covariance fields contain zero. Do not treat these values as calibrated uncertainty estimates.

## Recording and transport

```ts
import { encodeRos2Mcap, ros2Clock, ros2Imu } from '@danielsimonjr/physjs';

const bytes = encodeRos2Mcap([
  { topic: '/clock', message: ros2Clock(sample.time) },
  { topic: '/imu', message: ros2Imu('imu_link', sample), received: sample.time + 0.005 },
]);
```

Pass a synchronous iterable in desired file order. Each topic has one type and an independent sequence starting at zero. The log time defaults to the acquisition stamp. An optional `received` time in seconds records delivery lag without changing the stamped measurement. The file embeds message definitions, stores messages uncompressed, and omits optional indexes, summaries and checksums. For a buffered capture, `encodeRos2Mcap` assembles the entire file in memory with a 4 GiB size limit. For a longer capture, pipe the chunks from `streamRos2Mcap(records)` to a binary sink as shown in the example. Finish the iteration to write the footer. This keeps memory use proportional to the largest message plus the topic and schema tables.

For [clocked acquisition](INSTRUMENTS.md), call `updateSensors(manager)` after each world step. Pass each packet returned by `drainSensorPackets(manager)` to `ros2SensorRecord(packet, topic, frameId)`. The packet's actual sample time goes into the message and its available time into the MCAP log. Neither changes if a consumer is late. The [restart test](../../functions/tests/ros2-sensors.test.ts) saves both the physical world and the acquisition manager of a motorized track. After restoring with `restore` followed by `restoreSensors`, it compares delayed and noisy measurements, drive telemetry, all recorded bytes and the final world checksum.

Networking, DDS discovery, quality of service and incoming command application remain the responsibility of the application.

## Interoperability checks

[Tests](../../functions/tests/ros2.test.ts) compare encoded bytes against [independent fixtures](../../functions/tests/fixtures/ros2-jazzy.json) created with rosbags 0.11.11, `get_typestore(Stores.ROS2_JAZZY)` and `serialize_cdr`. The inputs in the tests include UTF-8 joint names, a missing depth pixel, an incomplete scan, an absent orientation and both Twist byte orders.

The following independent check uses mcap 1.7.0, mcap-ros2-support 0.7.0 and rosbags 0.11.11. It decoded all 22 example messages and reproduced their CDR bytes using the Jazzy type definitions. These tools run in a separate Python environment.

```python
from mcap.reader import make_reader
from mcap_ros2.decoder import DecoderFactory
from rosbags.typesys import Stores, get_typestore

store = get_typestore(Stores.ROS2_JAZZY)
with open('/tmp/physjs.mcap', 'rb') as stream:
    reader = make_reader(stream, decoder_factories=[DecoderFactory()])
    assert reader.get_header().profile == 'ros2'
    records = list(reader.iter_decoded_messages())
    assert len(records) == 22
    for schema, channel, record, decoded in records:
        value = store.deserialize_cdr(record.data, schema.name)
        assert bytes(store.serialize_cdr(value, schema.name)) == record.data
```
