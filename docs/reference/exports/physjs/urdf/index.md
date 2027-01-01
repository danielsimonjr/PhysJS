[PhysJS Reference](../../index.md) / URDF

# URDF

<!-- BEGIN GENERATED (api-docs-gen) -->

39 public exports in category **URDF**.

| Export | Kind | Description |
| --- | --- | --- |
| [`commandUrdfActuator`](commandUrdfActuator.md) | function | `commandUrdfActuator(robot, actuator, command?)` commands a single-actuator URDF `SimpleTransmission` in actuator units (`speed`, `position` |
| [`commandUrdfMotor`](commandUrdfMotor.md) | function | `commandUrdfMotor(robot, name, command?)` commands a scalar URDF joint (`hinge` or `prismatic`) directly in joint units using `speed`, `posi |
| [`commandUrdfTransmission`](commandUrdfTransmission.md) | function | `commandUrdfTransmission(robot, name, command?)` atomically commands both joints of a coupled URDF transmission (`DifferentialTransmission`  |
| [`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md) | function | Submit an atomic multi-actuator command across a general URDF transmission network. Effort commands scale all channels proportionally when a |
| [`composeTransmissionNetworks`](composeTransmissionNetworks.md) | function | Compose a chain of transmission stages from joint side (stages[0]) to actuator side (stages[last]). Adjacent stages match ports by name, all |
| [`CoupledTransmission`](CoupledTransmission.md) | interface | Signed actuator and joint reductions in role order. Offsets use joint units. |
| [`coupledTransmissionSensors`](coupledTransmissionSensors.md) | function | `coupledTransmissionSensors(tx, absolutePosition, torqueSensor)` maps actuator-side ROS Control absolute encoder positions and torque-sensor |
| [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) | function | `coupledTransmissionToActuators(tx, states, convention?)` maps a pair of joint `TransmissionState` records `[joint1, joint2]` back to actuat |
| [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) | function | `coupledTransmissionToJoints(tx, states, convention?)` maps a pair of actuator `TransmissionState` records `[actuator1, actuator2]` to joint |
| [`createTransmissionNetwork`](createTransmissionNetwork.md) | function | Validate and freeze a general N x M transmission network descriptor. |
| [`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) | function | `getUrdfActuatorCoordinate(robot, actuator)` reads the live `{ position, speed }` of a named URDF actuator in actuator units, supporting bot |
| [`getUrdfTransmissionNetworkState`](getUrdfTransmissionNetworkState.md) | function | Read live joint and actuator states across a general URDF transmission network. Without `jointEfforts`, the effort is the reaction of the jo |
| [`getUrdfTransmissionState`](getUrdfTransmissionState.md) | function | `getUrdfTransmissionState(robot, name, jointEfforts?)` reads the live joint pair (`joints: [j1, j2]`) and mapped actuator pair (`actuators:  |
| [`importUrdf`](importUrdf.md) | function | `importUrdf(document, options?)` parses a structural XML DOM tree whose `documentElement` is a URDF `<robot>` element and constructs a loade |
| [`NetworkActuatorMapOptions`](NetworkActuatorMapOptions.md) | interface | Optional nullspace pre-tension when mapping joint efforts to an over-actuated actuator space. |
| [`parseUrdfObj`](parseUrdfObj.md) | function | `parseUrdfObj(text)` parses a triangulated Wavefront OBJ text string into `{ vertices, indices }` suitable for a `UrdfMesh` returned from `i |
| [`parseUrdfStl`](parseUrdfStl.md) | function | `parseUrdfStl(source)` parses an ASCII (`string`, `Uint8Array`, or `ArrayBuffer`) or binary (`Uint8Array` or `ArrayBuffer`) STL mesh into `{ |
| [`TransmissionEffortConvention`](TransmissionEffortConvention.md) | type | ROS Control 0.20.0 uses a distinct effort convention for four-bar linkages. |
| [`TransmissionNetwork`](TransmissionNetwork.md) | interface | Linear multi-DOF transmission network relating N joints to M >= N actuators: a = R * (q - offsets),   a_dot = R * q_dot,   tau_j = R^T * tau |
| [`transmissionNetworkFromCoupled`](transmissionNetworkFromCoupled.md) | function | Convert an existing 2x2 coupled URDF transmission (differential or fourBar) into a TransmissionNetwork. |
| [`transmissionNetworkFromSimple`](transmissionNetworkFromSimple.md) | function | Convert an existing 1x1 ROS SimpleTransmission into a TransmissionNetwork. |
| [`transmissionNetworkToActuators`](transmissionNetworkToActuators.md) | function | Transform joint states (length N) to actuator states (length M) via a = R(q - offsets), tau_a = (R^+)^T tau_j + nullspace. |
| [`transmissionNetworkToJoints`](transmissionNetworkToJoints.md) | function | Transform actuator states (length M) to joint states (length N) via q = R^+ a + offsets, tau_j = R^T tau_a. Positions and speeds that no joi |
| [`TransmissionState`](TransmissionState.md) | interface | Position, speed and effort on one side of a transmission. |
| [`transmissionToActuator`](transmissionToActuator.md) | function | `transmissionToActuator({ reduction, offset }, state)` maps a single-joint `TransmissionState` (`{ position, speed, effort }`) from joint sp |
| [`transmissionToJoint`](transmissionToJoint.md) | function | `transmissionToJoint({ reduction, offset }, state)` maps a single-actuator `TransmissionState` (`{ position, speed, effort }`) from actuator |
| [`urdfCollisionBounds`](urdfCollisionBounds.md) | function | `urdfCollisionBounds(robot, name?)` computes the world-space axis-aligned bounding box (`Aabb`) spanning all colliders on the entire robot ( |
| [`UrdfContactMaterial`](UrdfContactMaterial.md) | type | Coefficients use PhysJS units. Supplied friction and restitution use minimum mixing. |
| [`UrdfCoupledTransmission`](UrdfCoupledTransmission.md) | interface | Two actuators and joints sorted by their XML roles. |
| [`urdfLinkPose`](urdfLinkPose.md) | function | `urdfLinkPose(robot, id)` returns the current world-space pose `{ position, rotation }` of the authored URDF link frame named `id`, resolvin |
| [`UrdfMesh`](UrdfMesh.md) | interface | Vertex and face data for a mesh in a robot description. |
| [`UrdfMotorCommand`](UrdfMotorCommand.md) | type | Motor targets and effort limits for a robot joint. |
| [`UrdfNode`](UrdfNode.md) | interface | Node in the parsed robot description. |
| [`UrdfOptions`](UrdfOptions.md) | interface | Controls for loading a robot description. |
| [`UrdfPose`](UrdfPose.md) | interface | Position and orientation in the robot model. |
| [`UrdfRobot`](UrdfRobot.md) | interface | Robot assembled from a URDF description. |
| [`UrdfTransmission`](UrdfTransmission.md) | interface | Named mapping between an actuator and a robot joint. |
| [`UrdfTransmissionCommand`](UrdfTransmissionCommand.md) | type | Paired targets use actuator units. Motor caps are per joint. Open-loop effort commands can additionally bound each actuator. |
| [`UrdfTransmissionNetworkCommand`](UrdfTransmissionNetworkCommand.md) | type | Atomic command in actuator order across a general URDF transmission network. |

<!-- END GENERATED -->
