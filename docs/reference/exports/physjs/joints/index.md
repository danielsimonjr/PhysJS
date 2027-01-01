[PhysJS Reference](../../index.md) / Joints

# Joints

<!-- BEGIN GENERATED (api-docs-gen) -->

92 public exports in category **Joints**.

| Export | Kind | Description |
| --- | --- | --- |
| [`addClutch`](addClutch.md) | function | `addClutch(world, spec)` connects two continuous-angle rotary joints (or brakes one joint against `{ fixed: true }`) with a passive dry-fric |
| [`addJoint`](addJoint.md) | function | `addJoint(world, descriptor)` validates a `JointDescriptor`, inserts the live joint connecting two distinct bodies (`bodyA` and `bodyB`) fro |
| [`addPlanetary`](addPlanetary.md) | function | `addPlanetary(world, spec)` connects three continuous-angle rotary joints (at most one `{ fixed: true }`) with a balanced epicyclic/differen |
| [`addShaftEngine`](addShaftEngine.md) | function | `addShaftEngine(world, spec)` attaches a speed-mapped engine (`torqueCurve`, optional parasitic `lossCurve`, and optional `governor` with st |
| [`addShaftGearbox`](addShaftGearbox.md) | function | `addShaftGearbox(world, spec)` attaches a stepped mechanical gearbox (`gears`, optional `reverseRatio`, `shiftBands`, synchronizer and engag |
| [`addTorqueConverter`](addTorqueConverter.md) | function | `addTorqueConverter(world, spec)` attaches a hydrodynamic torque converter (`capacityFactor` and `torqueRatio` curves, optional oil `thermal |
| [`ClutchDescriptor`](ClutchDescriptor.md) | interface | *Unverified: no doc comment* |
| [`ClutchSettings`](ClutchSettings.md) | type | *Unverified: no doc comment* |
| [`ClutchState`](ClutchState.md) | interface | *Unverified: no doc comment* |
| [`ClutchThermalOptions`](ClutchThermalOptions.md) | interface | *Unverified: no doc comment* |
| [`ClutchThermalState`](ClutchThermalState.md) | interface | *Unverified: no doc comment* |
| [`evaluateTorqueConverter`](evaluateTorqueConverter.md) | function | `evaluateTorqueConverter(map, speeds)` evaluates a hydrodynamic torque-converter map (`capacityFactor` and `torqueRatio` tables vs speed rat |
| [`getBodyJoints`](getBodyJoints.md) | function | List all live joint handles attached to `body`, in insertion order. |
| [`getClutchState`](getClutchState.md) | function | `getClutchState(world, id)` reads the live slip angle/speed, engagement `status` (`"locked"`, `"slipping"`, `"overrunning"`, `"released"`, o |
| [`getCylindricalState`](getCylindricalState.md) | function | Current axial translation/speed (m, m/s) and rotation angle/speed (rad, rad/s) of a `cylindrical` joint. |
| [`getJoint`](getJoint.md) | function | `getJoint(world, handle)` returns the stored `JointRecord` for a live `JointHandle` in `world`, or `undefined` if the handle is invalid or h |
| [`getJointAxisCoordinate`](getJointAxisCoordinate.md) | function | `getJointAxisCoordinate(world, handle, axis)` returns the instantaneous `{ position, speed }` along a single `JointAxis` (`LinX`, `LinY`, `L |
| [`getJointCoordinate`](getJointCoordinate.md) | function | `getJointCoordinate(world, handle)` returns the instantaneous scalar `{ position, speed }` of a 1-DOF joint (`hinge`, `revolute`, `screw`, ` |
| [`getJointReaction`](getJointReaction.md) | function | `getJointReaction(world, handle, source?)` returns the last step's mean constraint `{ force, torque }` acting on `bodyB` at its anchor in wo |
| [`getJointSeparation`](getJointSeparation.md) | function | Instantaneous linear (m) and angular (rad) constraint separation of a joint. Returns zero on free, slack or in-range degrees of freedom. |
| [`getJointUserData`](getJointUserData.md) | function | Read the application metadata associated with a live joint, or `undefined`. |
| [`getPlanetaryState`](getPlanetaryState.md) | function | `getPlanetaryState(world, id)` reads the live ratios, assembly `phase`, phase `error`, velocity constraint residual `speed`, port `positions |
| [`getPogoState`](getPogoState.md) | function | `getPogoState(world, handle)` returns the live projected `{ length, velocity, impulse }` of a 2-D `pogo` joint (`length` in m along `bodyB`' |
| [`getScrewState`](getScrewState.md) | function | Current helical translation/speed (m, m/s), unwrapped angle/speed (rad, rad/s) and pitch (m/rev) of a `screw` joint. |
| [`getShaftEngineState`](getShaftEngineState.md) | function | `getShaftEngineState(world, id)` reads the live status, command, firing state (`running`), manifold `opening`, port positions/speeds, `relat |
| [`getShaftGearboxState`](getShaftGearboxState.md) | function | `getShaftGearboxState(world, id)` reads `enabled`, the requested `selector`, the current `gear` (which `phase` may show as not yet fully eng |
| [`getSphericalAngles`](getSphericalAngles.md) | function | `getSphericalAngles(world, handle)` decomposes a 3-D `spherical` joint's current relative orientation into `{ coneAngle, twistAngle }` in ra |
| [`getTorqueConverterState`](getTorqueConverterState.md) | function | `getTorqueConverterState(world, id)` reads the live hydrodynamic map evaluation (`speedRatio`, `slippage`, `capacityFactor`, `torqueRatio`,  |
| [`getTransmissionState`](getTransmissionState.md) | function | `getTransmissionState(world, handle)` returns the live pitch-point geometry (`pointA`, `pointB`, common tangent `direction`) and signed surf |
| [`getUniversalJointState`](getUniversalJointState.md) | function | `getUniversalJointState(world, handle)` returns the live world-space anchor positions (`anchorA`, `anchorB`), journal unit axes (`axisA`, `a |
| [`getWheelState`](getWheelState.md) | function | `getWheelState(world, handle)` returns the live `{ travel, steeringAngle, spinSpeed }` of a 2-D or 3-D `wheel` joint (`travel` in m along th |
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
| [`removeClutch`](removeClutch.md) | function | `removeClutch(world, id)` removes the named clutch from `world` and wakes its connected shaft bodies when active. |
| [`removeJoint`](removeJoint.md) | function | `removeJoint(world, handle)` deletes the live joint `handle` from `world`, clears its `userData` and any dependent shaft couplings, and wake |
| [`removePlanetary`](removePlanetary.md) | function | `removePlanetary(world, id)` removes the named planetary gear constraint from `world` and wakes its connected shafts. |
| [`removeShaftEngine`](removeShaftEngine.md) | function | `removeShaftEngine(world, id)` removes the named shaft engine from `world` and wakes its connected shafts. |
| [`removeShaftGearbox`](removeShaftGearbox.md) | function | `removeShaftGearbox(world, id)` removes the named shaft gearbox from `world` and wakes its connected shafts. |
| [`removeTorqueConverter`](removeTorqueConverter.md) | function | `removeTorqueConverter(world, id)` removes the named torque converter from `world` and wakes its connected shafts. |
| [`setClutch`](setClutch.md) | function | `setClutch(world, id, settings)` atomically updates a live clutch's `torqueLimit` and/or `modulation` (clamped to `[0, 1]`), clearing warm-s |
| [`setCylindricalAngularLimits`](setCylindricalAngularLimits.md) | function | Update or clear the rotary angle limits on a `cylindrical` joint. |
| [`setCylindricalAngularMotor`](setCylindricalAngularMotor.md) | function | Update the rotary velocity motor on a `cylindrical` joint, or omit both arguments to disengage. |
| [`setCylindricalAngularServo`](setCylindricalAngularServo.md) | function | Set a torque-limited rotary position servo on a `cylindrical` joint. |
| [`setCylindricalAngularSpring`](setCylindricalAngularSpring.md) | function | Set or clear the rotary frequency spring on a `cylindrical` joint. |
| [`setJointAxisLimits`](setJointAxisLimits.md) | function | `setJointAxisLimits(world, handle, axis, limits?)` sets or replaces the `[lower, upper]` stops on a single unlocked axis of a `generic` or ` |
| [`setJointAxisMotor`](setJointAxisMotor.md) | function | `setJointAxisMotor(world, handle, axis, motor?)` sets or replaces the per-axis motor/servo on a `generic` or `spherical` joint along `axis`  |
| [`setJointCollideConnected`](setJointCollideConnected.md) | function | `setJointCollideConnected(world, handle, collideConnected)` updates whether `bodyA` and `bodyB` may collide with each other across `handle`, |
| [`setJointConstraintTuning`](setJointConstraintTuning.md) | function | Configure or clear soft constraint spring tuning (`hertz`, `dampingRatio`) on a live joint. Pass `undefined` to revert to solver defaults. W |
| [`setJointEnabled`](setJointEnabled.md) | function | Enable or disable a joint without removing its handle or drive configuration. |
| [`setJointEventThresholds`](setJointEventThresholds.md) | function | Configure non-destructive force and torque thresholds on a live joint for emitting `jointThreshold` events. Omitting a key (or passing `{}`  |
| [`setJointForceThreshold`](setJointForceThreshold.md) | function | Set or clear a live joint's inclusive reaction force threshold (N) without waking bodies. |
| [`setJointFrames`](setJointFrames.md) | function | Updates a joint's anchors, axes or relative reference orientation in place, keeping its handle, warm-start/graph assignment and settings int |
| [`setJointLimits`](setJointLimits.md) | function | `setJointLimits(world, handle, limits?)` sets or replaces the `[lower, upper]` travel or angular stops on a driven single-axis joint (`hinge |
| [`setJointLockedAxes`](setJointLockedAxes.md) | function | `setJointLockedAxes(world, handle, mask)` replaces the locked-axis bitmask (`JointAxesMask`) of a live `generic` joint without resetting its |
| [`setJointMotor`](setJointMotor.md) | function | `setJointMotor(world, handle, speed?, maxEffort?)` installs a velocity motor on a single-axis driven joint (clearing any existing position s |
| [`setJointServo`](setJointServo.md) | function | `setJointServo(world, handle, target, stiffness, damping, maxEffort)` replaces any velocity motor on a driven single-axis joint with a force |
| [`setJointSpring`](setJointSpring.md) | function | `setJointSpring(world, handle, settings?)` updates spring stiffness/damping/restLength (for `spring` joints) or frequency-based axial/linear |
| [`setJointTorqueThreshold`](setJointTorqueThreshold.md) | function | Set or clear a live joint's inclusive reaction torque threshold (N m) without waking bodies. |
| [`setJointUserData`](setJointUserData.md) | function | Set or clear (`undefined`) the application metadata associated with a live joint. |
| [`setMotorDrive`](setMotorDrive.md) | function | `setMotorDrive(world, handle, drive?)` replaces the linear and/or angular velocity drive commands on a `motor` joint independently of its li |
| [`setMoverDrive`](setMoverDrive.md) | function | `setMoverDrive(world, handle, linearVelocity, maxVelocityForce)` updates the relative center velocity target (`m/s`) and independent per-axi |
| [`setPogoSpring`](setPogoSpring.md) | function | `setPogoSpring(world, handle, restLength, hertz, dampingRatio)` retunes a 2-D `pogo` joint's `restLength` (m), spring frequency `hertz` (Hz) |
| [`setShaftEngine`](setShaftEngine.md) | function | `setShaftEngine(world, id, command)` updates `throttle`, `ignition`, and/or `starter` controls on a live shaft engine for the next step with |
| [`setShaftGearbox`](setShaftGearbox.md) | function | `setShaftGearbox(world, id, selector)` queues the next gear selection (`"auto"`, `-1` reverse, `0` neutral, or `1..gears.length`) on a live  |
| [`setSphericalDrive`](setSphericalDrive.md) | function | `setSphericalDrive(world, handle, drive?)` replaces the 3-D rotation spring (`hertz`, `dampingRatio`, `targetRotation`) and/or angular veloc |
| [`setSphericalLimits`](setSphericalLimits.md) | function | `setSphericalLimits(world, handle, limits?)` sets or replaces the swing `coneAngle` (rad) and/or `twistLimits` (`[min, max]` rad) on a 3-D ` |
| [`setWheelSteering`](setWheelSteering.md) | function | `setWheelSteering(world, handle, steeringAngle, drive?)` sets the target steering angle (rad) around the suspension axis of a 3-D `wheel` jo |
| [`setWheelSteeringLimits`](setWheelSteeringLimits.md) | function | `setWheelSteeringLimits(world, handle, limits?)` sets or replaces the `[min, max]` steering stops (rad) on a 3-D `wheel` joint independently |
| [`setWheelSuspension`](setWheelSuspension.md) | function | `setWheelSuspension(world, handle, suspensionHertz, suspensionDampingRatio)` switches a `wheel` joint's suspension to frequency-parameterize |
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
