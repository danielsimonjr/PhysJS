[PhysJS Reference](../../index.md) / URDF

# URDF

<!-- BEGIN GENERATED (api-docs-gen) -->

39 public exports in category **URDF**.

| Export | Kind | Description |
| --- | --- | --- |
| [`commandUrdfActuator`](commandUrdfActuator.md) | function | Command in actuator units. Returns the limited actuator effort, or speed for both speed and position requests. Omit the command to release t |
| [`commandUrdfMotor`](commandUrdfMotor.md) | function | Sample a motor command before advancing the world. The position target is the desired coordinate at the end of dt. Speed persists until chan |
| [`commandUrdfTransmission`](commandUrdfTransmission.md) | function | Submit one complete command in actuator role order. Report accepted actuator speeds or efforts. Omit the command to release both drives. |
| [`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md) | function | Submit an atomic multi-actuator command across a general URDF transmission network. Effort commands scale all channels proportionally when a |
| [`composeTransmissionNetworks`](composeTransmissionNetworks.md) | function | Compose a chain of transmission stages from joint side (stages[0]) to actuator side (stages[last]). Adjacent stages match ports by name, all |
| [`CoupledTransmission`](CoupledTransmission.md) | interface | Signed actuator and joint reductions in role order. Offsets use joint units. |
| [`coupledTransmissionSensors`](coupledTransmissionSensors.md) | function | ROS absolute encoders and torque sensors. Differential bypass swaps the absolute channels. |
| [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) | function | Transform from joint to actuator space, including back-driven motion and torque. |
| [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) | function | Transform from actuator to joint space. The default effort map preserves power. |
| [`createTransmissionNetwork`](createTransmissionNetwork.md) | function | Validate and freeze a general N x M transmission network descriptor. |
| [`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) | function | Read the position and speed of the named actuator. |
| [`getUrdfTransmissionNetworkState`](getUrdfTransmissionNetworkState.md) | function | Read live joint and actuator states across a general URDF transmission network. Without `jointEfforts`, the effort is the reaction of the jo |
| [`getUrdfTransmissionState`](getUrdfTransmissionState.md) | function | Live joint and actuator state. By default effort reads the last velocity motor reaction. Pass measured joint efforts for externally applied  |
| [`importUrdf`](importUrdf.md) | function | Import a single connected rigid-link tree, including any mimic offsets. |
| [`NetworkActuatorMapOptions`](NetworkActuatorMapOptions.md) | interface | Optional nullspace pre-tension when mapping joint efforts to an over-actuated actuator space. |
| [`parseUrdfObj`](parseUrdfObj.md) | function | Read a triangulated Wavefront OBJ string. Ignore visual, UV and normal data. |
| [`parseUrdfStl`](parseUrdfStl.md) | function | Read one ASCII or binary STL mesh and weld exactly matching vertices. Binary detection uses the triangle count, even if the header begins wi |
| [`TransmissionEffortConvention`](TransmissionEffortConvention.md) | type | ROS Control 0.20.0 uses a distinct effort convention for four-bar linkages. |
| [`TransmissionNetwork`](TransmissionNetwork.md) | interface | Linear multi-DOF transmission network relating N joints to M >= N actuators: a = R * (q - offsets), a_dot = R * q_dot, tau_j = R^T * tau_a.  |
| [`transmissionNetworkFromCoupled`](transmissionNetworkFromCoupled.md) | function | Convert an existing 2x2 coupled URDF transmission (differential or fourBar) into a TransmissionNetwork. |
| [`transmissionNetworkFromSimple`](transmissionNetworkFromSimple.md) | function | Convert an existing 1x1 ROS SimpleTransmission into a TransmissionNetwork. |
| [`transmissionNetworkToActuators`](transmissionNetworkToActuators.md) | function | Transform joint states (length N) to actuator states (length M) via a = R(q - offsets), tau_a = (R^+)^T tau_j + nullspace. |
| [`transmissionNetworkToJoints`](transmissionNetworkToJoints.md) | function | Transform actuator states (length M) to joint states (length N) via q = R^+ a + offsets, tau_j = R^T tau_a. Positions and speeds that no joi |
| [`TransmissionState`](TransmissionState.md) | interface | Position, speed and effort on one side of a transmission. |
| [`transmissionToActuator`](transmissionToActuator.md) | function | Convert joint position, speed and effort to actuator units. |
| [`transmissionToJoint`](transmissionToJoint.md) | function | Transform a measured or commanded position, speed and effort while preserving shaft power. |
| [`urdfCollisionBounds`](urdfCollisionBounds.md) | function | Union of current collider bounds on the robot or one physical body. Welded names select their owner. Empty geometry has no bounds. |
| [`UrdfContactMaterial`](UrdfContactMaterial.md) | type | Coefficients use PhysJS units. Supplied friction and restitution use minimum mixing. |
| [`UrdfCoupledTransmission`](UrdfCoupledTransmission.md) | interface | Two actuators and joints sorted by their XML roles. |
| [`urdfLinkPose`](urdfLinkPose.md) | function | Resolve the authored link frame from its current centre-of-mass pose. |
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
