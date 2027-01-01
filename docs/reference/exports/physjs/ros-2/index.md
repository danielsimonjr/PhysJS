[PhysJS Reference](../../index.md) / ROS 2

# ROS 2

<!-- BEGIN GENERATED (api-docs-gen) -->

77 public exports in category **ROS 2**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyRos2RassorDriver`](applyRos2RassorDriver.md) | function | Apply only the addressed speed settings. Untouched joints keep their previous targets. |
| [`applyRos2ViperDriver`](applyRos2ViperDriver.md) | function | Apply once before each rigid step. URDF limits can reduce requested efforts and speeds. |
| [`createRos2Bridge`](createRos2Bridge.md) | function | Attach before the first serverInfo frame. Use a dedicated application-owned socket. The caller is responsible for connection deadlines, clos |
| [`createRos2ServiceHost`](createRos2ServiceHost.md) | function | Host ROS 2 services over a Foxglove WebSocket v1 server socket. Advertises CDR services, dispatches incoming `ServiceCallRequest` frames (op |
| [`createRos2VelocityController`](createRos2VelocityController.md) | function | Apply a ROS geometry_msgs/Twist to a kinematic body immediately before each rigid step. |
| [`encodeRos2Mcap`](encodeRos2Mcap.md) | function | ROS 2 profile, uncompressed unchunked MCAP with inline schemas, no optional indexes or CRC. |
| [`readRos2ChangeState`](readRos2ChangeState.md) | function | A negative ChangeState response is a valid result from the service. |
| [`readRos2ChangeStateRequest`](readRos2ChangeStateRequest.md) | function | Decode a lifecycle_msgs/srv/ChangeState request carrying `lifecycle_msgs/msg/Transition`. |
| [`readRos2DriverInputs`](readRos2DriverInputs.md) | function | Read a Chrono vehicle command with its signed ROS stamp, in nanoseconds. |
| [`readRos2Empty`](readRos2Empty.md) | function | Validate an empty XCDR1 struct (`std_srvs/srv/Empty` request/response). |
| [`readRos2RassorDriver`](readRos2RassorDriver.md) | function | *Unverified: no doc comment* |
| [`readRos2SetBoolRequest`](readRos2SetBoolRequest.md) | function | Decode a `std_srvs/srv/SetBool` request (little- or big-endian XCDR1). |
| [`readRos2SetBoolResponse`](readRos2SetBoolResponse.md) | function | Decode a `std_srvs/srv/SetBool` response (little- or big-endian XCDR1). |
| [`readRos2State`](readRos2State.md) | function | Decode the lifecycle_msgs/State field of a GetState response. |
| [`readRos2TriggerResponse`](readRos2TriggerResponse.md) | function | Decode a `std_srvs/srv/Trigger` response (little- or big-endian XCDR1). |
| [`readRos2Twist`](readRos2Twist.md) | function | Decode an encapsulated ROS 2 Twist from an application-owned transport. |
| [`readRos2ViperControl`](readRos2ViperControl.md) | function | *Unverified: no doc comment* |
| [`readRos2ViperDriver`](readRos2ViperDriver.md) | function | *Unverified: no doc comment* |
| [`ROS2_BRIDGE_PROTOCOLS`](ROS2_BRIDGE_PROTOCOLS.md) | const | Offer both names when constructing the WebSocket. |
| [`ros2ActuatorState`](ros2ActuatorState.md) | function | ChROSActuatorStateHandler fields, in N, normalized spool, Pa, Pa and normalized command. |
| [`Ros2BodyAcceleration`](Ros2BodyAcceleration.md) | interface | The two acceleration vectors at the centre of mass, in world axes. |
| [`ros2BodyState`](ros2BodyState.md) | function | Chrono 10 ChROSBodyHandler conventions. Pose and linear quantities use world axes. Angular quantities use body axes. Acceleration includes g |
| [`Ros2BridgeOptions`](Ros2BridgeOptions.md) | interface | *Unverified: no doc comment* |
| [`ros2ChangeState`](ros2ChangeState.md) | function | lifecycle_msgs/srv/ChangeState request with an unsigned transition ID and optional label. |
| [`ros2ChangeStateResponse`](ros2ChangeStateResponse.md) | function | Encode a lifecycle_msgs/srv/ChangeState response boolean. |
| [`ros2Clock`](ros2Clock.md) | function | Convert simulation time to a ROS 2 clock message. |
| [`ros2CraneState`](ros2CraneState.md) | function | ChROSCraneStateHandler extension in metres and rate in m/s. |
| [`ros2Definition`](ros2Definition.md) | function | ROS message definition with transitive field definitions for a self-contained MCAP schema. |
| [`Ros2Delivery`](Ros2Delivery.md) | interface | A log timestamp is independent of any acquisition timestamp in the CDR payload. |
| [`ros2DepthImage`](ros2DepthImage.md) | function | Depth in metres. Infinity in the source is encoded as a quiet NaN (REP 118). |
| [`ros2DriverInputs`](ros2DriverInputs.md) | function | chrono_ros_interfaces/DriverInputs also permits an empty header frame ID. |
| [`Ros2DriverInputs`](Ros2DriverInputs-interface-2.md) | interface | *Unverified: no doc comment* |
| [`ros2Empty`](ros2Empty.md) | function | Encode an empty XCDR1 struct (`std_srvs/srv/Empty` request/response). |
| [`ros2GetState`](ros2GetState.md) | function | Jazzy lifecycle_msgs/srv/GetState request. ROS inserts one octet for an empty structure. |
| [`Ros2HostedService`](Ros2HostedService.md) | interface | One hosted ROS 2 service binding with its XCDR1 request/response handler. |
| [`ros2Imu`](ros2Imu.md) | function | Unavailable orientation is signalled by orientation_covariance[0] = -1. |
| [`Ros2JointSample`](Ros2JointSample.md) | interface | Values of the joints at one sample time. |
| [`ros2JointState`](ros2JointState.md) | function | Encode a set of joint readings for ROS 2. |
| [`ros2Lidar`](ros2Lidar.md) | function | Encode a lidar scan as a ROS 2 message. |
| [`ros2MagneticField`](ros2MagneticField.md) | function | Convert a magnetic field reading to a ROS 2 message. |
| [`Ros2Message`](Ros2Message.md) | interface | ROS 2 message and its type information. |
| [`ros2NavSatFix`](ros2NavSatFix.md) | function | WGS84 latitude and longitude in degrees, ellipsoid height in metres. |
| [`ros2Odometry`](ros2Odometry.md) | function | Encode an odometry sample for ROS 2. |
| [`ros2Radar`](ros2Radar.md) | function | Encode radar returns as a ROS 2 message. |
| [`ros2RassorDriver`](ros2RassorDriver.md) | function | *Unverified: no doc comment* |
| [`Ros2RassorDriver`](Ros2RassorDriver-interface-2.md) | interface | *Unverified: no doc comment* |
| [`Ros2RassorJoints`](Ros2RassorJoints.md) | interface | Joint order is left front, right front, left rear, right rear. Drums and arms use front, rear. |
| [`Ros2Record`](Ros2Record.md) | interface | ROS 2 message record for an MCAP stream. |
| [`Ros2RoverSpeed`](Ros2RoverSpeed.md) | interface | *Unverified: no doc comment* |
| [`ros2RoverState`](ros2RoverState.md) | function | The rover payload omits the header. It carries the same fields as the Chrono body. |
| [`ros2SensorRecord`](ros2SensorRecord.md) | function | Preserve capture and delivery times even when the application drains packets in batches. |
| [`Ros2Service`](Ros2Service.md) | interface | *Unverified: no doc comment* |
| [`Ros2ServiceHostOptions`](Ros2ServiceHostOptions.md) | interface | Options for hosting ROS 2 services over a Foxglove WebSocket v1 connection. |
| [`Ros2ServiceSchema`](Ros2ServiceSchema.md) | interface | Request or response schema descriptor advertised over Foxglove WebSocket v1. |
| [`ros2SetBoolRequest`](ros2SetBoolRequest.md) | function | Encode a `std_srvs/srv/SetBool` request. |
| [`ros2SetBoolResponse`](ros2SetBoolResponse.md) | function | Encode a `std_srvs/srv/SetBool` response. |
| [`Ros2Socket`](Ros2Socket.md) | interface | The subset of WebSocket required by the bridge. No DOM types are required. |
| [`ros2StateResponse`](ros2StateResponse.md) | function | Encode a lifecycle_msgs/srv/GetState response carrying `lifecycle_msgs/msg/State`. |
| [`Ros2Topic`](Ros2Topic.md) | interface | *Unverified: no doc comment* |
| [`Ros2Transform`](Ros2Transform.md) | interface | Transform between ROS 2 frames. |
| [`ros2Transforms`](ros2Transforms.md) | function | World-to-body poses, with each parent naming the PhysJS world frame. |
| [`ros2TriggerRequest`](ros2TriggerRequest.md) | function | Encode a `std_srvs/srv/Trigger` request. |
| [`ros2TriggerResponse`](ros2TriggerResponse.md) | function | Encode a `std_srvs/srv/Trigger` response. |
| [`ros2Twist`](ros2Twist.md) | function | Convert motion data to a ROS 2 twist message. |
| [`Ros2Type`](Ros2Type.md) | type | Supported ROS 2 message type. |
| [`ros2VehicleInput`](ros2VehicleInput.md) | function | Chrono 10's ROS driver handler reads steering, throttle and braking. The application selects the gear. |
| [`Ros2VelocityOptions`](Ros2VelocityOptions.md) | interface | *Unverified: no doc comment* |
| [`ros2ViperControl`](ros2ViperControl.md) | function | *Unverified: no doc comment* |
| [`Ros2ViperControl`](Ros2ViperControl-interface-2.md) | interface | *Unverified: no doc comment* |
| [`ros2ViperDriver`](ros2ViperDriver.md) | function | *Unverified: no doc comment* |
| [`Ros2ViperDriver`](Ros2ViperDriver-interface-2.md) | interface | *Unverified: no doc comment* |
| [`Ros2ViperJoints`](Ros2ViperJoints.md) | interface | Positive wheel speeds are forward. Native Viper shaft speeds have the opposite sign. |
| [`ros2ViperState`](ros2ViperState.md) | function | Apply one command to a copy of the prior settings. Omit bytes to hold the last command. |
| [`Ros2ViperState`](Ros2ViperState-interface-2.md) | interface | *Unverified: no doc comment* |
| [`ros2ViperTorques`](ros2ViperTorques.md) | function | Wheel torques in N m at the given forward speeds (rad/s). |
| [`streamRos2Mcap`](streamRos2Mcap.md) | function | Stream a ROS 2 MCAP file with inline schemas. Consume to completion to write the footer. |
| [`validateRos2Topic`](validateRos2Topic.md) | function | *Unverified: no doc comment* |

<!-- END GENERATED -->
