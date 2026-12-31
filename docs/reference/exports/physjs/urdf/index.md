[PhysJS Reference](../../index.md) / URDF

# URDF

<!-- BEGIN GENERATED (api-docs-gen) -->

28 public exports in category **URDF**.

| Export | Kind | Description |
| --- | --- | --- |
| [`commandUrdfActuator`](commandUrdfActuator.md) | function | Command in actuator units. Returns the limited actuator effort, or speed for both speed and position requests. Omit the command to release t |
| [`commandUrdfMotor`](commandUrdfMotor.md) | function | Sample a motor command before advancing the world. The position target is the desired coordinate at the end of dt. Speed persists until chan |
| [`commandUrdfTransmission`](commandUrdfTransmission.md) | function | Submit one complete command in actuator role order. Report accepted actuator speeds or efforts. Omit the command to release both drives. |
| [`CoupledTransmission`](CoupledTransmission.md) | interface | Signed actuator and joint reductions in role order. Offsets use joint units. |
| [`coupledTransmissionSensors`](coupledTransmissionSensors.md) | function | ROS absolute encoders and torque sensors. Differential bypass swaps the absolute channels. |
| [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) | function | Transform from joint to actuator space, including back-driven motion and torque. |
| [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) | function | Transform from actuator to joint space. The default effort map preserves power. |
| [`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) | function | Read the position and speed of the named actuator. |
| [`getUrdfTransmissionState`](getUrdfTransmissionState.md) | function | Live joint and actuator state. By default effort reads the last velocity motor reaction. Pass measured joint efforts for externally applied  |
| [`importUrdf`](importUrdf.md) | function | Import a single connected rigid-link tree, including any mimic offsets. |
| [`parseUrdfObj`](parseUrdfObj.md) | function | Read a triangulated Wavefront OBJ string. Ignore visual, UV and normal data. |
| [`parseUrdfStl`](parseUrdfStl.md) | function | Read one ASCII or binary STL mesh and weld exactly matching vertices. Binary detection uses the triangle count, even if the header begins wi |
| [`TransmissionEffortConvention`](TransmissionEffortConvention.md) | type | ROS Control 0.20.0 uses a distinct effort convention for four-bar linkages. |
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

<!-- END GENERATED -->
