[PhysJS Reference](../../index.md) / Joints

# Joints

<!-- BEGIN GENERATED (api-docs-gen) -->

88 public exports in category **Joints**.

| Export | Kind | Description |
| --- | --- | --- |
| [`addClutch`](addClutch.md) | function | Connect two continuous-angle joints or brake one against ground. |
| [`addJoint`](addJoint.md) | function | Adds a joint between two bodies and returns its handle. |
| [`addPlanetary`](addPlanetary.md) | function | Connect live continuous-angle hinges or revolutes. Positions at assembly set the phase. |
| [`addShaftEngine`](addShaftEngine.md) | function | Attach the crank and engine block to continuous-angle bearings. |
| [`addShaftGearbox`](addShaftGearbox.md) | function | *Unverified: no doc comment* |
| [`addTorqueConverter`](addTorqueConverter.md) | function | Attach a converter to existing continuous-angle bearings. |
| [`ClutchDescriptor`](ClutchDescriptor.md) | interface | *Unverified: no doc comment* |
| [`ClutchSettings`](ClutchSettings.md) | type | *Unverified: no doc comment* |
| [`ClutchState`](ClutchState.md) | interface | *Unverified: no doc comment* |
| [`ClutchThermalOptions`](ClutchThermalOptions.md) | interface | *Unverified: no doc comment* |
| [`ClutchThermalState`](ClutchThermalState.md) | interface | *Unverified: no doc comment* |
| [`evaluateTorqueConverter`](evaluateTorqueConverter.md) | function | Evaluate a converter map without attaching shafts, in pump, turbine, stator order. |
| [`getBodyJoints`](getBodyJoints.md) | function | List all live joint handles attached to `body`, in insertion order. |
| [`getClutchState`](getClutchState.md) | function | Read the current slip and signed reactions of both ports, including ground. |
| [`getCylindricalState`](getCylindricalState.md) | function | Current axial translation/speed (m, m/s) and rotation angle/speed (rad, rad/s) of a `cylindrical` joint. |
| [`getJoint`](getJoint.md) | function | The stored joint, or `undefined` for a handle that is not live. |
| [`getJointAxisCoordinate`](getJointAxisCoordinate.md) | function | Current generic or spherical axis position and its time derivative. |
| [`getJointCoordinate`](getJointCoordinate.md) | function | Instantaneous scalar position and speed. Hinges report radians, linear joints metres. |
| [`getJointReaction`](getJointReaction.md) | function | Last step's mean force (N) and pure couple (N m) on B at its anchor, world frame. |
| [`getJointSeparation`](getJointSeparation.md) | function | Instantaneous linear (m) and angular (rad) constraint separation of a joint. Returns zero on free, slack or in-range degrees of freedom. |
| [`getJointUserData`](getJointUserData.md) | function | Read the application metadata associated with a live joint, or `undefined`. |
| [`getPlanetaryState`](getPlanetaryState.md) | function | *Unverified: no doc comment* |
| [`getPogoState`](getPogoState.md) | function | Current projected length (m), spring speed (m/s) and normal impulse (N s). |
| [`getScrewState`](getScrewState.md) | function | Current helical translation/speed (m, m/s), unwrapped angle/speed (rad, rad/s) and pitch (m/rev) of a `screw` joint. |
| [`getShaftEngineState`](getShaftEngineState.md) | function | *Unverified: no doc comment* |
| [`getShaftGearboxState`](getShaftGearboxState.md) | function | *Unverified: no doc comment* |
| [`getSphericalAngles`](getSphericalAngles.md) | function | Current swing angle and signed twist from the reference orientation, in radians. |
| [`getTorqueConverterState`](getTorqueConverterState.md) | function | Read the current map and last applied reactions separately. |
| [`getTransmissionState`](getTransmissionState.md) | function | Pitch geometry and signed surface speeds (m/s) along the common tangent. Returns undefined while there is no valid line of contact. |
| [`getUniversalJointState`](getUniversalJointState.md) | function | Read the two journal axes and anchor positions in world space. Positive angular error means the angle between journals exceeds a right angle |
| [`getWheelState`](getWheelState.md) | function | Signed suspension travel (m), steering angle (rad) and relative axle speed (rad/s). |
| [`isJointEnabled`](isJointEnabled.md) | function | Whether a live joint currently participates in stepping and pair exclusion. |
| [`JointFrameEdit`](JointFrameEdit.md) | interface | Updates to a joint's anchor points, axes or relative reference orientation. |
| [`jointHandles`](jointHandles.md) | function | List all live joint handles in the world, in insertion order. |
| [`JointMimic`](JointMimic.md) | interface | Signed affine relation between scalar coordinates. Defaults are k = 1 and b = 0. |
| [`JointSeparation`](JointSeparation.md) | interface | Instantaneous linear (m) and angular (rad) constraint separation of a joint. |
| [`JointSpring`](JointSpring.md) | type | Spring parameters for a joint. |
| [`MotorDrive`](MotorDrive.md) | type | Motor settings for a driven joint. |
| [`PlanetaryDescriptor`](PlanetaryDescriptor.md) | interface | *Unverified: no doc comment* |
| [`PlanetaryMesh`](PlanetaryMesh.md) | interface | Tooth law referred to the second wheel (last port). |
| [`PlanetaryMeshState`](PlanetaryMeshState.md) | interface | *Unverified: no doc comment* |
| [`PlanetaryState`](PlanetaryState.md) | interface | *Unverified: no doc comment* |
| [`removeClutch`](removeClutch.md) | function | Remove the coupling and wake its shaft bodies. |
| [`removeJoint`](removeJoint.md) | function | Removes a joint and wakes its bodies. |
| [`removePlanetary`](removePlanetary.md) | function | *Unverified: no doc comment* |
| [`removeShaftEngine`](removeShaftEngine.md) | function | *Unverified: no doc comment* |
| [`removeShaftGearbox`](removeShaftGearbox.md) | function | *Unverified: no doc comment* |
| [`removeTorqueConverter`](removeTorqueConverter.md) | function | Remove the converter and its reaction from all affected bearings. |
| [`setClutch`](setClutch.md) | function | Set the capacity atomically. Re-engagement never imposes an angle target. |
| [`setCylindricalAngularLimits`](setCylindricalAngularLimits.md) | function | Update or clear the rotary angle limits on a `cylindrical` joint. |
| [`setCylindricalAngularMotor`](setCylindricalAngularMotor.md) | function | Update the rotary velocity motor on a `cylindrical` joint, or omit both arguments to disengage. |
| [`setCylindricalAngularServo`](setCylindricalAngularServo.md) | function | Set a torque-limited rotary position servo on a `cylindrical` joint. |
| [`setCylindricalAngularSpring`](setCylindricalAngularSpring.md) | function | Set or clear the rotary frequency spring on a `cylindrical` joint. |
| [`setJointAxisLimits`](setJointAxisLimits.md) | function | Replace a pair of axis stops. Omit the limits to release the stops. |
| [`setJointAxisMotor`](setJointAxisMotor.md) | function | Replace a single generic or spherical motor. Omit the command to disengage it. |
| [`setJointCollideConnected`](setJointCollideConnected.md) | function | Allow or suppress contacts between the connected bodies. A different excluding joint can still block the pair. Wakes both bodies on a change |
| [`setJointEnabled`](setJointEnabled.md) | function | Enable or disable a joint without removing its handle or drive configuration. |
| [`setJointFrames`](setJointFrames.md) | function | Updates a joint's anchors, axes or relative reference orientation in place, keeping its handle, warm-start/graph assignment and settings int |
| [`setJointLimits`](setJointLimits.md) | function | Change travel or angular bounds, or omit the limits to remove both stops. |
| [`setJointLockedAxes`](setJointLockedAxes.md) | function | Change a generic joint's locked axes without changing its reference pose. |
| [`setJointMotor`](setJointMotor.md) | function | Change a velocity motor, or omit both speed and maximum effort to turn it off. |
| [`setJointServo`](setJointServo.md) | function | Replace an axis velocity drive with a force-limited position servo. |
| [`setJointSpring`](setJointSpring.md) | function | Replace the axial, frame or spring-joint settings, preserving any independent velocity drive. |
| [`setJointUserData`](setJointUserData.md) | function | Set or clear (`undefined`) the application metadata associated with a live joint. |
| [`setMotorDrive`](setMotorDrive.md) | function | Replace a motor joint's velocity commands independently of its springs. |
| [`setMoverDrive`](setMoverDrive.md) | function | Replace the mover's centre velocity and independent per-axis force caps. |
| [`setPogoSpring`](setPogoSpring.md) | function | Retune a pogo without discarding its internal velocity or impulse. |
| [`setShaftEngine`](setShaftEngine.md) | function | Change controls for the next step without resetting the intake or firing latch. |
| [`setShaftGearbox`](setShaftGearbox.md) | function | Queue the next sampled selection. A neutral request releases on the next solve. |
| [`setSphericalDrive`](setSphericalDrive.md) | function | Replace both spherical drive commands. Omitted drives disengage. |
| [`setSphericalLimits`](setSphericalLimits.md) | function | Replace the spherical swing and twist stops. Omitted limits disengage. |
| [`setWheelSteering`](setWheelSteering.md) | function | Steer a 3D wheel around its suspension axis, optionally replacing the drive settings. |
| [`setWheelSteeringLimits`](setWheelSteeringLimits.md) | function | Change 3D steering limits independently of suspension travel and axle speed. |
| [`setWheelSuspension`](setWheelSuspension.md) | function | Set suspension frequency and damping ratio in place of absolute stiffness and damping. |
| [`ShaftEngineCommand`](ShaftEngineCommand.md) | type | *Unverified: no doc comment* |
| [`ShaftEngineDescriptor`](ShaftEngineDescriptor.md) | interface | *Unverified: no doc comment* |
| [`ShaftEngineGovernor`](ShaftEngineGovernor.md) | type | *Unverified: no doc comment* |
| [`ShaftEngineState`](ShaftEngineState.md) | type | *Unverified: no doc comment* |
| [`ShaftGearboxDescriptor`](ShaftGearboxDescriptor.md) | interface | *Unverified: no doc comment* |
| [`ShaftGearboxState`](ShaftGearboxState.md) | type | *Unverified: no doc comment* |
| [`ShaftGearSelector`](ShaftGearSelector.md) | type | *Unverified: no doc comment* |
| [`SphericalDrive`](SphericalDrive.md) | type | Target controls for a spherical joint. |
| [`SphericalLimits`](SphericalLimits.md) | type | Bounds on spherical joint rotation. |
| [`SteeringDrive`](SteeringDrive.md) | type | Controls for a steering joint. |
| [`TorqueConverterDescriptor`](TorqueConverterDescriptor.md) | interface | *Unverified: no doc comment* |
| [`TorqueConverterFlow`](TorqueConverterFlow.md) | interface | *Unverified: no doc comment* |
| [`TorqueConverterMap`](TorqueConverterMap.md) | interface | *Unverified: no doc comment* |
| [`TorqueConverterState`](TorqueConverterState.md) | interface | *Unverified: no doc comment* |

<!-- END GENERATED -->
