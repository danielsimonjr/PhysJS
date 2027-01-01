[PhysJS Reference](../../index.md) / ROS 2

# ROS 2

<!-- BEGIN GENERATED (api-docs-gen) -->

77 public exports in category **ROS 2**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyRos2RassorDriver`](applyRos2RassorDriver.md) | function | `applyRos2RassorDriver(robot, joints, data)` decodes a `chrono_ros_interfaces/msg/RassorDriver` CDR payload `data` and atomically installs ` |
| [`applyRos2ViperDriver`](applyRos2ViperDriver.md) | function | `applyRos2ViperDriver(robot, joints, state, dt)` computes Viper DC-motor wheel torques from the current URDF hinge speeds via `ros2ViperTorq |
| [`createRos2Bridge`](createRos2Bridge.md) | function | `createRos2Bridge(socket, options)` attaches a Foxglove WebSocket (`foxglove.websocket.v1` / `foxglove.sdk.v1`) CDR pub/sub and service clie |
| [`createRos2ServiceHost`](createRos2ServiceHost.md) | function | Host ROS 2 services over a Foxglove WebSocket v1 server socket. Advertises CDR services, dispatches incoming `ServiceCallRequest` frames (op |
| [`createRos2VelocityController`](createRos2VelocityController.md) | function | `createRos2VelocityController(world, body, options?)` creates a dead-man-timeout controller that decodes incoming `geometry_msgs/msg/Twist`  |
| [`encodeRos2Mcap`](encodeRos2Mcap.md) | function | `encodeRos2Mcap(records)` buffers all chunks produced by `streamRos2Mcap(records)` into a single contiguous `Uint8Array` containing a ROS 2  |
| [`readRos2ChangeState`](readRos2ChangeState.md) | function | `readRos2ChangeState(data)` decodes an encapsulated XCDR1 `lifecycle_msgs/srv/ChangeState` response (`bool success`) into a JavaScript `bool |
| [`readRos2ChangeStateRequest`](readRos2ChangeStateRequest.md) | function | Decode a lifecycle_msgs/srv/ChangeState request carrying `lifecycle_msgs/msg/Transition`. |
| [`readRos2DriverInputs`](readRos2DriverInputs.md) | function | `readRos2DriverInputs(data)` decodes an encapsulated XCDR1 `chrono_ros_interfaces/msg/DriverInputs` payload `data` into `{ frameId, stamp, s |
| [`readRos2Empty`](readRos2Empty.md) | function | Validate an empty XCDR1 struct (`std_srvs/srv/Empty` request/response). |
| [`readRos2RassorDriver`](readRos2RassorDriver.md) | function | `readRos2RassorDriver(bytes)` decodes an encapsulated XCDR1 `chrono_ros_interfaces/msg/RassorDriver` payload into `{ wheels, drums, arms }`, |
| [`readRos2SetBoolRequest`](readRos2SetBoolRequest.md) | function | Decode a `std_srvs/srv/SetBool` request (little- or big-endian XCDR1). |
| [`readRos2SetBoolResponse`](readRos2SetBoolResponse.md) | function | Decode a `std_srvs/srv/SetBool` response (little- or big-endian XCDR1). |
| [`readRos2State`](readRos2State.md) | function | `readRos2State(data)` decodes an encapsulated XCDR1 `lifecycle_msgs/srv/GetState` response (`lifecycle_msgs/msg/State`) into `{ id, label }` |
| [`readRos2TriggerResponse`](readRos2TriggerResponse.md) | function | Decode a `std_srvs/srv/Trigger` response (little- or big-endian XCDR1). |
| [`readRos2Twist`](readRos2Twist.md) | function | `readRos2Twist(data)` decodes a 52-byte encapsulated XCDR1 `geometry_msgs/msg/Twist` payload `data` into `{ linear, angular }`, supporting b |
| [`readRos2ViperControl`](readRos2ViperControl.md) | function | `readRos2ViperControl(bytes)` decodes an encapsulated XCDR1 `chrono_ros_interfaces/msg/ViperDCMotorControl` payload into `{ steering, liftin |
| [`readRos2ViperDriver`](readRos2ViperDriver.md) | function | `readRos2ViperDriver(bytes)` decodes an encapsulated XCDR1 `chrono_ros_interfaces/msg/ViperDriver` payload into `{ steering, lifting }`, val |
| [`ROS2_BRIDGE_PROTOCOLS`](ROS2_BRIDGE_PROTOCOLS.md) | const | Offer both names when constructing the WebSocket. |
| [`ros2ActuatorState`](ros2ActuatorState.md) | function | `ros2ActuatorState(time, state, force, command)` encodes a hydraulic actuator snapshot matching Chrono 10's `ChROSActuatorStateHandler` layo |
| [`Ros2BodyAcceleration`](Ros2BodyAcceleration.md) | interface | The two acceleration vectors at the centre of mass, in world axes. |
| [`ros2BodyState`](ros2BodyState.md) | function | `ros2BodyState(world, body, name, acceleration)` encodes the pose, twist, and linear/angular acceleration of a 3-D `body` in `world` at `wor |
| [`Ros2BridgeOptions`](Ros2BridgeOptions.md) | interface | *Unverified: no doc comment* |
| [`ros2ChangeState`](ros2ChangeState.md) | function | `ros2ChangeState(id, label?)` encodes a `lifecycle_msgs/srv/ChangeState` request (`lifecycle_msgs/msg/Transition` with `uint8 id` and option |
| [`ros2ChangeStateResponse`](ros2ChangeStateResponse.md) | function | Encode a lifecycle_msgs/srv/ChangeState response boolean. |
| [`ros2Clock`](ros2Clock.md) | function | `ros2Clock(time)` encodes simulation `time` in seconds as a `Ros2Message` of type `'rosgraph_msgs/msg/Clock'` containing an encapsulated lit |
| [`ros2CraneState`](ros2CraneState.md) | function | `ros2CraneState(time, motion)` encodes hydraulic cylinder extension (`motion.stroke`, m) and extension rate (`motion.speed`, m/s) matching C |
| [`ros2Definition`](ros2Definition.md) | function | `ros2Definition(type)` returns the self-contained ROS 2 `.msg` schema definition string for `type` with all transitive nested message defini |
| [`Ros2Delivery`](Ros2Delivery.md) | interface | A log timestamp is independent of any acquisition timestamp in the CDR payload. |
| [`ros2DepthImage`](ros2DepthImage.md) | function | `ros2DepthImage(frameId, image)` encodes a `DepthFrame` (`{ time, width, height, depth }`) into a REP 118 little-endian `32FC1` `sensor_msgs |
| [`ros2DriverInputs`](ros2DriverInputs.md) | function | `ros2DriverInputs(time, input, frameId?)` encodes Chrono vehicle driver controls (`{ steering, throttle, braking, clutch }`) at simulation ` |
| [`Ros2DriverInputs`](Ros2DriverInputs-interface-2.md) | interface | *Unverified: no doc comment* |
| [`ros2Empty`](ros2Empty.md) | function | Encode an empty XCDR1 struct (`std_srvs/srv/Empty` request/response). |
| [`ros2GetState`](ros2GetState.md) | function | `ros2GetState()` returns the 5-byte encapsulated XCDR1 `lifecycle_msgs/srv/GetState` request payload (`Uint8Array.of(0, 1, 0, 0, 0)`), inclu |
| [`Ros2HostedService`](Ros2HostedService.md) | interface | One hosted ROS 2 service binding with its XCDR1 request/response handler. |
| [`ros2Imu`](ros2Imu.md) | function | `ros2Imu(frameId, sample)` encodes an `ImuSample` (`{ time, interval, accelerometer, gyroscope }`; `interval` is not encoded) into a `sensor |
| [`Ros2JointSample`](Ros2JointSample.md) | interface | Values of the joints at one sample time. |
| [`ros2JointState`](ros2JointState.md) | function | `ros2JointState(frameId, sample)` encodes a `Ros2JointSample` (`{ time, names, position?, velocity?, effort? }`) into an encapsulated XCDR1  |
| [`ros2Lidar`](ros2Lidar.md) | function | `ros2Lidar(frameId, scan)` encodes a `ScanFrame<LidarReturn>` (`{ time, width, height, returns }`) into a `sensor_msgs/msg/PointCloud2` `Ros |
| [`ros2MagneticField`](ros2MagneticField.md) | function | `ros2MagneticField(frameId, sample)` encodes a 3-component magnetic field measurement (`{ time, magneticField }`, in tesla) into a `sensor_m |
| [`Ros2Message`](Ros2Message.md) | interface | ROS 2 message and its type information. |
| [`ros2NavSatFix`](ros2NavSatFix.md) | function | `ros2NavSatFix(frameId, sample)` encodes a WGS84 geodetic position sample (`{ time, latitude, longitude, altitude }` with latitude/longitude |
| [`ros2Odometry`](ros2Odometry.md) | function | `ros2Odometry(world, link)` encodes the pose and body-frame linear and angular velocities of `link.body` in 3-D `world` at `world.time` into |
| [`ros2Radar`](ros2Radar.md) | function | `ros2Radar(frameId, scan)` encodes a `ScanFrame<RadarReturn>` (`{ time, width, height, returns }`) into a `sensor_msgs/msg/PointCloud2` `Ros |
| [`ros2RassorDriver`](ros2RassorDriver.md) | function | `ros2RassorDriver(time, input)` encodes a `Ros2RassorDriver` speed command (`{ wheels, drums, arms }`) at simulation `time` into an encapsul |
| [`Ros2RassorDriver`](Ros2RassorDriver-interface-2.md) | interface | *Unverified: no doc comment* |
| [`Ros2RassorJoints`](Ros2RassorJoints.md) | interface | Joint order is left front, right front, left rear, right rear. Drums and arms use front, rear. |
| [`Ros2Record`](Ros2Record.md) | interface | ROS 2 message record for an MCAP stream. |
| [`Ros2RoverSpeed`](Ros2RoverSpeed.md) | interface | *Unverified: no doc comment* |
| [`ros2RoverState`](ros2RoverState.md) | function | `ros2RoverState(world, body, model, acceleration)` encodes the headerless Chrono rover state (`chrono_ros_interfaces/msg/Viper` or `chrono_r |
| [`ros2SensorRecord`](ros2SensorRecord.md) | function | `ros2SensorRecord(packet, topic, frameId)` converts a `SensorPacket` emitted by `createSensorManager` into a `Ros2Record` (`{ topic, message |
| [`Ros2Service`](Ros2Service.md) | interface | *Unverified: no doc comment* |
| [`Ros2ServiceHostOptions`](Ros2ServiceHostOptions.md) | interface | Options for hosting ROS 2 services over a Foxglove WebSocket v1 connection. |
| [`Ros2ServiceSchema`](Ros2ServiceSchema.md) | interface | Request or response schema descriptor advertised over Foxglove WebSocket v1. |
| [`ros2SetBoolRequest`](ros2SetBoolRequest.md) | function | Encode a `std_srvs/srv/SetBool` request. |
| [`ros2SetBoolResponse`](ros2SetBoolResponse.md) | function | Encode a `std_srvs/srv/SetBool` response. |
| [`Ros2Socket`](Ros2Socket.md) | interface | The subset of WebSocket required by the bridge. No DOM types are required. |
| [`ros2StateResponse`](ros2StateResponse.md) | function | Encode a lifecycle_msgs/srv/GetState response carrying `lifecycle_msgs/msg/State`. |
| [`Ros2Topic`](Ros2Topic.md) | interface | *Unverified: no doc comment* |
| [`Ros2Transform`](Ros2Transform.md) | interface | Transform between ROS 2 frames. |
| [`ros2Transforms`](ros2Transforms.md) | function | `ros2Transforms(world, links)` encodes the current world-to-body 3-D poses of all `links` in `world` at `world.time` into a `tf2_msgs/msg/TF |
| [`ros2TriggerRequest`](ros2TriggerRequest.md) | function | Encode a `std_srvs/srv/Trigger` request. |
| [`ros2TriggerResponse`](ros2TriggerResponse.md) | function | Encode a `std_srvs/srv/Trigger` response. |
| [`ros2Twist`](ros2Twist.md) | function | `ros2Twist(time, linear, angular)` encodes 3-component `linear` velocity (m/s) and `angular` velocity (rad/s) vectors at simulation `time` i |
| [`Ros2Type`](Ros2Type.md) | type | Supported ROS 2 message type. |
| [`ros2VehicleInput`](ros2VehicleInput.md) | function | `ros2VehicleInput(data, gear, clutch?)` decodes a `chrono_ros_interfaces/msg/DriverInputs` CDR payload `data` via `readRos2DriverInputs` and |
| [`Ros2VelocityOptions`](Ros2VelocityOptions.md) | interface | *Unverified: no doc comment* |
| [`ros2ViperControl`](ros2ViperControl.md) | function | `ros2ViperControl(time, input)` encodes a `Ros2ViperControl` command (`{ steering, lifting, stallTorque, noLoadSpeed }`) into an encapsulate |
| [`Ros2ViperControl`](Ros2ViperControl-interface-2.md) | interface | *Unverified: no doc comment* |
| [`ros2ViperDriver`](ros2ViperDriver.md) | function | `ros2ViperDriver(time, input)` encodes a `Ros2ViperDriver` command (`{ steering, lifting }`, with up to 4 wheel steering angles in radians a |
| [`Ros2ViperDriver`](Ros2ViperDriver-interface-2.md) | interface | *Unverified: no doc comment* |
| [`Ros2ViperJoints`](Ros2ViperJoints.md) | interface | Positive wheel speeds are forward. Native Viper shaft speeds have the opposite sign. |
| [`ros2ViperState`](ros2ViperState.md) | function | `ros2ViperState(previous?, bytes?)` creates or updates a persistent `Ros2ViperState` (`{ steering, lifting, stallTorque, noLoadSpeed }`) fro |
| [`Ros2ViperState`](Ros2ViperState-interface-2.md) | interface | *Unverified: no doc comment* |
| [`ros2ViperTorques`](ros2ViperTorques.md) | function | `ros2ViperTorques(state, speeds)` evaluates the linear DC-motor torque-speed curve for all four Viper rover wheels given a `Ros2ViperState`  |
| [`streamRos2Mcap`](streamRos2Mcap.md) | function | `streamRos2Mcap(records)` is a generator that lazily yields `Uint8Array` chunks forming a valid uncompressed, unchunked ROS 2 profile MCAP f |
| [`validateRos2Topic`](validateRos2Topic.md) | function | `validateRos2Topic(topic)` validates that `topic` is a fully qualified ROS 2 topic name matching `/^\/(?:[A-Za-z_]\w*\/)*[A-Za-z_]\w*$/`, re |

<!-- END GENERATED -->
