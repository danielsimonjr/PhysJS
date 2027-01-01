# ROS 2 messages, live topics, services and MCAP recordings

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
| `ros2NavSatFix` | sensor_msgs/NavSatFix | GPS fix in WGS84 degrees and ellipsoid metres, unknown covariance. A lost fix has status −1 and NaN coordinates |
| `ros2DepthImage` | sensor_msgs/Image | 32FC1 optical depth in metres in top-left pixel order, NaN for a miss |
| `ros2Lidar` | sensor_msgs/PointCloud2 | Organized float32 x, y, z and range in metres |
| `ros2Radar` | sensor_msgs/PointCloud2 | Lidar fields plus radial_velocity in m/s and doppler_hz in Hz |
| `ros2Twist`, `readRos2Twist` | geometry_msgs/Twist | Linear velocity in m/s and angular velocity in rad/s. Reading accepts little- or big-endian XCDR1. |

A missed beam keeps its place in the cloud, fills its fields with NaN and clears the dense flag. Unknown sensor covariance and unused pose and twist covariance fields contain zero. Do not treat these values as calibrated uncertainty estimates.

### Chrono body and vehicle messages

`ros2BodyState(world, body, name, acceleration)` returns `pose`, `twist` and `accel` samples for the three [Chrono 10 body topics](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono_ros/handlers/ChROSBodyHandler.cpp). Its `body` field combines them as [chrono_ros_interfaces/Body](https://github.com/projectchrono/chrono_ros_interfaces/blob/a15959da579a653694fedde18ce8759674a8ab10/msg/Body.msg). The header uses simulation time and the supplied body name. The external Chrono node uses its own ROS clock. To match its convention the position, orientation, linear velocity and linear acceleration refer to the world. Angular velocity and angular acceleration are in body axes. Supply `{linear, angular}` in world axes at the centre of mass, in m/s² and rad/s². Use kinematic acceleration, including gravity during free fall. IMU specific force has a different meaning.

For [DriverInputs](https://github.com/projectchrono/chrono_ros_interfaces/blob/a15959da579a653694fedde18ce8759674a8ab10/msg/vehicle/DriverInputs.msg), `ros2DriverInputs(time, controls, frameId)` writes steering in [−1, 1], with positive steering to the right, and throttle, braking and clutch in [0, 1]. The frame defaults to an empty string. The header still carries the supplied time. `readRos2DriverInputs` returns those four values, the frame ID and the signed nanosecond stamp. Validate freshness on the application clock before each command. For a wheeled vehicle, `applyVehicle(world, vehicle, ros2VehicleInput(data, 'auto'), dt)` applies steering, throttle and braking, matching [the ROS driver handler](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono_ros/handlers/vehicle/ChROSDriverInputsHandler_ros.cpp). Select a gear explicitly for manual shifting. With a clutch-capable powertrain a third argument of `'engagement'` copies the clutch field and `'pedal'` inverts it. A shaft converter interprets that fraction as lockup.

`ros2ActuatorState(time, state, force, command)` writes a one-dimensional `actuator_state` with force in N, normalized spool, the first two chamber pressures in Pa and valve command. `ros2CraneState(time, motion)` writes `crane_state` with stroke in m and speed in m/s. Both match the [multibody ROS handlers](https://github.com/projectchrono/chrono/tree/10.0.0/src/chrono_ros/handlers/mbs). These Float64MultiArray payloads have no header. Their time travels in the recording metadata.

The [regression](../../functions/tests/ros2-chrono.test.ts) uses [11 Jazzy samples](../../functions/tests/fixtures/ros2-chrono.json). A native Chrono 10 ChBody supplied the reference fields for a rotated body. Jazzy generated the two custom interfaces from revision `a15959da`. A separate MCAP reader extracted all 11 PhysJS records. They matched rclpy serialization byte for byte, including five driver headers of different byte lengths. Both rigid steppers replayed a driver command on a shaft vehicle. This checks the wire format and frame conversion. It leaves DDS scheduling and the native handler's IPC path untested.

### Viper and Rassor commands

The [rover interfaces](https://github.com/projectchrono/chrono_ros_interfaces/tree/a15959da579a653694fedde18ce8759674a8ab10/msg/robot) use four wheel indices in left-front, right-front, left-back and right-back order. Arms and drums use front and back. The messages carry no header. Record receipt time separately.

- `ros2ViperDriver` and `readRos2ViperDriver` exchange up to four steering entries and a lift angle in radians. Wheel ID 4 addresses all steering motors.
- `ros2ViperControl` and `readRos2ViperControl` also transfer a stall torque and a no-load speed. Each motor setting has its own wheel ID from 0 through 3. Use `state = ros2ViperState(state, bytes)` to update the settings. Start with `ros2ViperState()` for 300 N m, π rad/s and zero angles. The returned arrays are independent copies. This application state can be stored as JSON alongside the simulation. Controls require finite, nonnegative stall torques and positive no-load speeds.
- `ros2ViperTorques(state, speeds)` gives forward torques for forward wheel rates in rad/s. They equal stall torque below zero, fall linearly to zero at the no-load speed and remain zero above it. [ViperDCMotorControl](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono_models/robot/viper/Viper.cpp) uses the opposite sign for both shaft variables. Steering saturates at ±π/6. The [native ROS handler](https://github.com/projectchrono/chrono/blob/10.0.0/src/chrono_ros/handlers/robot/viper/ChROSViperDCMotorControlHandler_ros.cpp) takes only the first steering entry. PhysJS processes entries in order, with the last applicable value winning. Use one wheel per command to reproduce the tested native sequence.
- `ros2RassorDriver` and `readRos2RassorDriver` exchange signed speed lists. Use `applyRos2RassorDriver(robot, {wheels, drums, arms}, data)` to update the addressed URDF drives. Other speed settings persist. Each addressed joint may only appear once.
- `ros2RoverState(world, body, model, acceleration)` encodes the headerless body fields with the axes described above. Use model `'Viper'` or `'Rassor'`.

Bind the URDF joint names in the order above. Wheel hinges must turn forward at positive rates. Use four steering and four lift hinges with positive rotation matching the incoming commands. Run `applyRos2ViperDriver(robot, {wheels, steering, lifts}, state, dt)` once per step. The wheels receive paired effort loads. Steering and lifting use target positions for the end of the step. Provide finite effort limits for speed and position drives. The [URDF motor](URDF.md) enforces configured limits. Bindings are checked before installation. The caller must enforce command timeouts.

The [rover tests](../../functions/tests/ros2-rover.test.ts) compare [26 Jazzy messages](../../functions/tests/fixtures/ros2-rover.json) and [256 native wheel samples](../../functions/tests/fixtures/chrono-viper.csv). The C++ probe initialized the Chrono 10 rover with cylindrical wheels and prescribed shaft rates at 64 updates. It changed one set of motor parameters every eight updates. All torque and angle outputs matched. The URDF checks use independent rotors in a fixed base. They do not establish equivalence of the suspension, terrain interaction or excavation loads. Rassor message compatibility was verified against its ROS interfaces.

## Live ROS 2 topics

Use a dedicated WebSocket connected to a [ROS 2 Foxglove bridge](https://docs.foxglove.dev/docs/getting-started/frameworks/ros2). The TypeScript client uses the [Foxglove WebSocket v1 protocol](https://github.com/foxglove/ws-protocol/blob/main/docs/spec.md) and sends serialized CDR samples directly. The external ROS node owns the DDS domain, QoS and discovery. The physics package needs no ROS installation. The application chooses the server and owns the connection.

The [live example](../../examples/ros2-live.mjs) runs a 3D kinematic body for up to 30 simulation seconds. With ROS 2 Jazzy and the Foxglove bridge installed, use an isolated local domain and start the bridge in a terminal.

```sh
export ROS_DOMAIN_ID=93 ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST
ros2 run foxglove_bridge foxglove_bridge --ros-args -p address:=127.0.0.1 -p port:=8765
```

In the repository, run `bun run build` and then `node examples/ros2-live.mjs`. Add `--wasm` for the WASM rigid stepper. Set `PHYSJS_ROS2_URL` to change the default loopback address. Use a trusted bridge and restrict which topics its clients can publish. To drive the body, use another ROS terminal in the same domain.

```sh
export ROS_DOMAIN_ID=93 ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST
ros2 topic pub --rate 10 /physjs/cmd_vel geometry_msgs/msg/Twist '{linear: {x: 1.0}, angular: {z: 0.5}}'
```

The simulation publishes `/physjs/clock`, `/physjs/tf` and `/physjs/odom`. Stopping the command publisher brings the body to rest after 0.25 simulation seconds. Timer scheduling can make these 10 ms simulation steps take longer than 10 ms of wall time.

### Connection and command lifetime

- Offer both names in `[...ROS2_BRIDGE_PROTOCOLS]` when creating a WebSocket. Call `createRos2Bridge(socket, options)` immediately, before the first message. The published protocol specifies `foxglove.websocket.v1`. The tested bridge negotiated `foxglove.sdk.v1`. The client sets the socket's binary type to `arraybuffer`.
- Declare each outgoing and incoming topic with its fully qualified name and type under `publish` or `subscribe`. The bridge accepts the types in the payload table. Await `ready` for negotiation and submission of outgoing channel declarations. DDS discovery takes additional time and early messages can be missed. The client follows channel advertisements and withdrawals, matching the exact type and CDR encoding. A retired subscription ID cannot route delayed frames to a new subscriber.
- Pass a `Ros2Record` to `publish`. The call returns false without sending if the proposed binary frame would take the socket above `maxBufferedBytes` (16 MiB by default). The caller chooses how to retry or drop it. Successful submission does not acknowledge delivery. The CDR payload carries its original stamp when the message type includes one. The optional MCAP receipt time has no field in the client publication frame.
- `onMessage` gets a topic, type, CDR data and the server's log time in nanoseconds. Decode incoming Twist commands with `readRos2Twist` or pass the data to a velocity controller. Other payloads remain raw. Optional `onTime` and `onStatus` callbacks receive server time and diagnostics. A level-two status without an `onStatus` handler ends the session. Failures reject `ready` during setup and invoke `onError` afterwards. Close the socket on failure. For a normal shutdown call `dispose()` to withdraw active subscriptions and publishers before closing. Create a new client on reconnect.
- `createRos2VelocityController(world, body, options)` accepts a 3D `kinematic-velocity` body. Its `receive(data)` method decodes and replaces the previous command. Call `apply()` before each rigid step to rotate both velocities from the current body orientation, or choose `frame: 'world'` for fixed axes. The controller sets both velocities to zero on expiry or if simulation time precedes receipt. An invalid Twist leaves the prior deadline unchanged. Call `stop()` on disconnection. The deadline uses simulation time and pauses with the simulation. Use an independent wall-clock watchdog when required. Recreate the controller and connection after restoring a scenario. Live commands and sockets are external to the snapshot.

### Service calls and lifecycle control

Declare each service by name and exact interface type when attaching the socket. The server must support services and CDR. The handshake can finish before discovery. Check `hasService` after discovery and handle withdrawal between that check and the call. For example, a simulation can use the state of a managed ROS controller to decide when to step.

```ts
import { createRos2Bridge, readRos2State, ros2GetState } from '@danielsimonjr/physjs';

const name = '/controller/get_state';
const client = createRos2Bridge(socket, {
  services: [{ name, type: 'lifecycle_msgs/srv/GetState' }],
  onError: reportError,
});
await client.ready;

async function controllerActive() {
  if (!client.hasService(name)) return false;
  const data = await client.callService(name, ros2GetState(), 500);
  return readRos2State(data).id === 3;
}
```

Use `ros2ChangeState(id, label)` and `readRos2ChangeState(bytes)` for a declared `lifecycle_msgs/srv/ChangeState` service. A negative reply means the transition request failed. Query the state separately to confirm completion. The [managed node lifecycle](https://design.ros2.org/articles/node_lifecycle.html) defines the transitions. Use an isolated test node when exercising changes.

For other interfaces, supply the encapsulated XCDR1 request and decode the returned XCDR1 bytes with the matching schema. The bridge checks encapsulation and service identity. The caller checks application data. Each call has its own ID and a wall-clock timeout in milliseconds, 10,000 by default. Backpressure rejects a call before transmission. A service failure or timeout rejects that call. Removal rejects outstanding calls to the service. Disconnect, protocol error and disposal reject all pending calls. Late responses are ignored. A timeout cannot undo a remote change. Check the actual state before retrying a command.

### Independent live checks

With ROS 2 Jazzy, Cyclone DDS, Foxglove bridge 3.6.0 and Node 24 on Linux, an rclpy subscriber decoded and reserialized 22 distinct payloads on 11 topics with identical bytes. The batch covered the original topic table with a separate lidar and radar topic. The subscriber returned a Twist command that PhysJS decoded. Messages were repeated during discovery. This measurement covers content and delivery in both directions. It does not establish throughput or loss rates.

In separate runs of the live example on TypeScript and WASM, the monitor published a 1 m/s command until motion began. It matched the timestamps of the three streams and compared TF and odometry X coordinates at each matched stamp. It observed 25 moving samples and then ten stationary samples on each backend.

The [drive regression](../../functions/tests/ros2-drive.test.ts) replays four [Jazzy CDR commands](../../functions/tests/fixtures/ros2-commands.json) on TypeScript, scalar WASM and SIMD WASM. An independent [Chrono 10 trajectory](../../functions/tests/fixtures/chrono-ros2-drive.csv) prescribes the same velocities on a free unit-mass body with identity inertia and no gravity. Apply commands in the initial body frame of each step with a 205 ms timeout. Across 65 steps of 10 ms, the maximum position component difference was below 1.3 × 10⁻¹⁶ m and quaternion component difference below 7 × 10⁻¹⁶. The Chrono run checks prescribed motion. It does not exercise Chrono's ROS transport. The [protocol tests](../../functions/tests/ros2-bridge.test.ts) cover both protocol names, channel reuse, backpressure, malformed input and disconnection.

On the same stack, a fresh rclpy LifecycleNode accepted six transitions. The client made concurrent pairs of GetState calls before the first change and after each change. All 14 reads and six writes matched rclpy serialization. The test advanced two rigid worlds only when the node reported state 3. TypeScript and WASM both traveled 0.02 m in two steps at 1 m/s.

### Hosting services

Use `createRos2ServiceHost(socket, options)` on an application-owned Foxglove WebSocket v1 server socket to advertise CDR ROS 2 services (`advertiseServices`), dispatch concurrent `ServiceCallRequest` frames (opcode 2) to sync or async handlers, and reply with `ServiceCallResponse` (opcode 3) or `serviceCallFailure`. Dynamic `advertiseService` and `unadvertiseService` update live clients and drop late responses for retired services. Standard server and client XCDR1 codecs are provided for `std_srvs/srv/Empty`, `std_srvs/srv/Trigger`, `std_srvs/srv/SetBool`, `lifecycle_msgs/srv/GetState` (`ros2StateResponse`), and `lifecycle_msgs/srv/ChangeState` (`readRos2ChangeStateRequest`, `ros2ChangeStateResponse`). Actions, parameter discovery, graph queries and direct DDS access remain outside scope.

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
