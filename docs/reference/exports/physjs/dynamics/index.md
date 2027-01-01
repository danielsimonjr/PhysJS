[PhysJS Reference](../../index.md) / Dynamics

# Dynamics

<!-- BEGIN GENERATED (api-docs-gen) -->

78 public exports in category **Dynamics**.

| Export | Kind | Description |
| --- | --- | --- |
| [`addPersistentLoad`](addPersistentLoad.md) | function | Sum a load into the persistent force and torque. |
| [`addRayVehicleWheel`](addRayVehicleWheel.md) | function | Append a wheel at zero rotation and return its index. |
| [`applyAngularImpulse`](applyAngularImpulse.md) | function | Change angular momentum with an impulse. |
| [`applyBuoyancy`](applyBuoyancy.md) | function | Hydrostatic force on a submerged volume at its centre of buoyancy. |
| [`applyDrag`](applyDrag.md) | function | Set nonnegative drag opposing relative motion at a point, force proportional to speed squared. |
| [`applyExplosion`](applyExplosion.md) | function | Applies surface-proximity, projected-cross-section blast impulses to dynamic colliders within `radius + falloff` of `position`, imparting re |
| [`applyForce`](applyForce.md) | function | Accumulates a world-frame force in newtons ([fx, fy] in 2-D or [fx, fy, fz] in 3-D) through a body's centre of mass for the next simulation  |
| [`applyForceAtPoint`](applyForceAtPoint.md) | function | Apply force at a point and include its moment about the body. |
| [`applyImpulse`](applyImpulse.md) | function | Apply an instantaneous impulse in N s at the centre of mass or a world point. |
| [`applyRayWheel`](applyRayWheel.md) | function | Apply a spring-damper suspension and friction-limited tyre forces before each chassis step. |
| [`applyTorque`](applyTorque.md) | function | Adds a world-frame torque, N m (`[tz]` about +z in 2-D). Only dynamic bodies respond. |
| [`bodyHandles`](bodyHandles.md) | function | List the current body handles in the world. |
| [`BodyMassProperties`](BodyMassProperties.md) | interface | A detached view of the principal moments and the body's world-space response to impulses. |
| [`box2DContactHooks`](box2DContactHooks.md) | function | Select one ordered compression sweep, integration, then ordered relaxation for contacts and the Box2D joint families in a planar world. |
| [`Box2DContactOptions`](Box2DContactOptions.md) | type | Live contact tuning. Joint recovery defaults to 60 Hz and damping ratio 2. Use the step's jointResponse map for individual overrides. |
| [`Box2DJointEvent`](Box2DJointEvent.md) | interface | Magnitudes sampled before removing the positional correction. |
| [`box2DJointEvents`](box2DJointEvents.md) | function | Read the most recent ordered step without consuming the reports. Pass a per-joint subscription map, or omit it to see all solved joints. |
| [`Box2DJointThreshold`](Box2DJointThreshold.md) | interface | Inclusive reaction thresholds in N and N m. |
| [`Box3DJointEvent`](Box3DJointEvent.md) | type | First qualifying compression load for an ordered spatial frame. |
| [`box3DJointEvents`](box3DJointEvents.md) | function | Read per-joint loads before relaxation from the most recent ordered Box3D step. |
| [`Box3DJointThreshold`](Box3DJointThreshold.md) | type | Inclusive spatial force and torque thresholds in N and N m. |
| [`CharacterAutostep`](CharacterAutostep.md) | interface | Step climbing controls for a character. |
| [`CharacterHit`](CharacterHit.md) | interface | Contact detected during character motion. |
| [`CharacterMove`](CharacterMove.md) | interface | Result of a character movement query. |
| [`CharacterOptions`](CharacterOptions.md) | interface | Settings for character motion and obstacle handling. |
| [`CharacterProposal`](CharacterProposal.md) | interface | Proposed character displacement before the move commits. |
| [`CharacterPush`](CharacterPush.md) | interface | A single impulse applied to a dynamic obstacle, in world coordinates. |
| [`CharacterPushOptions`](CharacterPushOptions.md) | interface | Parameters for a kinematic character that can push nearby dynamic obstacles. |
| [`clearPersistentLoad`](clearPersistentLoad.md) | function | Clear both components or just one without consuming any one-step accumulators. |
| [`ContactMaterial`](ContactMaterial.md) | type | The material value of a contact, combined from its colliders by the field's rule. |
| [`ContactResponse`](ContactResponse.md) | interface | Solver controls for contact stiffness, damping and restitution. |
| [`createRayVehicle`](createRayVehicle.md) | function | Create an impulse controller on an existing dynamic 3D body. |
| [`effectiveMassAtPoint`](effectiveMassAtPoint.md) | function | Effective mass in kg seen by an impulse along a world direction at a world point. Returns Infinity if the point cannot move in that directio |
| [`explode`](explode.md) | function | Outward centre impulses with linear attenuation, optionally occluded by solid static bodies. |
| [`ExplosionHit`](ExplosionHit.md) | interface | One shape impulse applied by {@link applyExplosion}. |
| [`ExplosionOptions`](ExplosionOptions.md) | interface | Options for {@link applyExplosion}. |
| [`getBodyMassProperties`](getBodyMassProperties.md) | function | Inspect a body's current mass and the world response including motion locks. |
| [`getForce`](getForce.md) | function | Reads the pending one-step force accumulator, N (`[fx, fy]` in 2-D). |
| [`getPersistentLoad`](getPersistentLoad.md) | function | Read independent copies of the persistent components, excluding gravity and one-step loads. |
| [`getRayVehicleState`](getRayVehicleState.md) | function | Copy settings and rolling history without the chassis handle. |
| [`getTorque`](getTorque.md) | function | Reads the pending one-step torque accumulator, N m (`[tz]` in 2-D). |
| [`IslandJob`](IslandJob.md) | interface | Structured-clone messages keep shared SolverBody references within a job. |
| [`IslandResult`](IslandResult.md) | interface | Result of partitioning the active dynamics into islands. |
| [`isSleeping`](isSleeping.md) | function | Whether a body is asleep. |
| [`JointResponse`](JointResponse.md) | interface | Per-step tuning of rigid joint constraints without modifying their drives. |
| [`LoadAdder`](LoadAdder.md) | type | Adds a load to a body's accumulator for the next step. |
| [`localPoint`](localPoint.md) | function | Transform a world point into the frame of a body. |
| [`localVector`](localVector.md) | function | Transform a world direction vector into the frame of a body (inverse rotation only). |
| [`moveCharacter`](moveCharacter.md) | function | Sweep and slide a convex character. Returns a proposal without mutating the world. |
| [`moveCharacterAndPush`](moveCharacterAndPush.md) | function | Propose a kinematic move and push dynamic neighbours with the untravelled normal motion. The character stays at its original pose. Obstacle  |
| [`NscContactOptions`](NscContactOptions.md) | interface | Per-step settings for non-smooth contact. Supply the same settings after restoring a snapshot. |
| [`NscJointOptions`](NscJointOptions.md) | interface | Scalar hard constraints sharing the contact iteration budget. Lock projects anchor error on A's moving marker and hinge tilt on quaternion c |
| [`PersistentLoad`](PersistentLoad.md) | interface | A world-space force in N and/or torque in N m held across simulation steps. |
| [`previewRayWheel`](previewRayWheel.md) | function | Sample a wheel's suspension and traction without applying loads or waking either body. |
| [`RayVehicle`](RayVehicle.md) | interface | *Unverified: no doc comment* |
| [`RayVehicleContact`](RayVehicleContact.md) | interface | *Unverified: no doc comment* |
| [`RayVehicleOptions`](RayVehicleOptions.md) | interface | *Unverified: no doc comment* |
| [`RayVehicleState`](RayVehicleState.md) | interface | *Unverified: no doc comment* |
| [`RayVehicleWheel`](RayVehicleWheel.md) | interface | *Unverified: no doc comment* |
| [`RayVehicleWheelOptions`](RayVehicleWheelOptions.md) | interface | *Unverified: no doc comment* |
| [`RayWheel`](RayWheel.md) | interface | Wheel modeled with a suspension ray. |
| [`resetForces`](resetForces.md) | function | Clears the pending one-step force accumulator on `body`. |
| [`resetTorques`](resetTorques.md) | function | Clears the pending one-step torque accumulator on `body`. |
| [`setPersistentLoad`](setPersistentLoad.md) | function | Replace both persistent components. Missing values are zero. |
| [`setRayVehicleState`](setRayVehicleState.md) | function | Restore a controller state on the existing chassis. |
| [`setRayVehicleWheel`](setRayVehicleWheel.md) | function | Replace the supplied settings and preserve the rolling angle. |
| [`solveCharacterCollisionImpulses`](solveCharacterCollisionImpulses.md) | function | Apply frictionless, inelastic impulses to the dynamic bodies hit by a character proposal. Returns the character velocity after equal recoil. |
| [`SolvedContact`](SolvedContact.md) | interface | Contact data after the constraint solve. |
| [`solveIslandJob`](solveIslandJob.md) | function | Worker entry point. Operates on an isolated copy of the job's constraint graph. |
| [`StepHooks`](StepHooks.md) | interface | Callbacks for the phases of a simulation step. |
| [`StepProfile`](StepProfile.md) | interface | Optional wall-clock diagnostics. Durations are in milliseconds, outside the snapshot. |
| [`updateRayVehicle`](updateRayVehicle.md) | function | Apply wheel impulses to the chassis before stepping the world. |
| [`velocityAtLocalPoint`](velocityAtLocalPoint.md) | function | Linear velocity in world space of a material point given in body-local coordinates, v + ω × (R · local). |
| [`velocityAtPoint`](velocityAtPoint.md) | function | Linear velocity of a material point in world space, v + ω × r. |
| [`wakeBody`](wakeBody.md) | function | Wakes a body (queueing `wake` if it slept) and restarts its sleep timer. |
| [`WheelContact`](WheelContact.md) | interface | Contact detected along a wheel ray. |
| [`worldPoint`](worldPoint.md) | function | Transform a point from body coordinates to world coordinates. |
| [`worldVector`](worldVector.md) | function | Transform a direction vector from body coordinates to world coordinates (rotation only). |

<!-- END GENERATED -->
