[PhysJS Reference](../../index.md) / Dynamics

# Dynamics

<!-- BEGIN GENERATED (api-docs-gen) -->

78 public exports in category **Dynamics**.

| Export | Kind | Description |
| --- | --- | --- |
| [`addPersistentLoad`](addPersistentLoad.md) | function | `addPersistentLoad(world, body, load, wake?)` adds a force and a torque to the persistent load of a dynamic body. Each later `step` applies  |
| [`addRayVehicleWheel`](addRayVehicleWheel.md) | function | `addRayVehicleWheel(car, options)` adds a wheel to a ray vehicle and returns its index, which starts at 0. |
| [`applyAngularImpulse`](applyAngularImpulse.md) | function | `applyAngularImpulse(world, body, value)` adds an angular impulse to the dynamic body that `body` names and changes its angular velocity imm |
| [`applyBuoyancy`](applyBuoyancy.md) | function | `applyBuoyancy(world, body, point, density, volume)` adds the hydrostatic force `-density volume gravity`, in newtons, at the world point `p |
| [`applyDrag`](applyDrag.md) | function | `applyDrag(world, body, point, flow, density, area, coefficient)` adds a quadratic drag force at the world point `point` for one step: `0.5  |
| [`applyExplosion`](applyExplosion.md) | function | `applyExplosion(world, options)` applies one blast impulse to each enabled solid collider of a dynamic body whose surface is within reach of |
| [`applyForce`](applyForce.md) | function | `applyForce(world, body, force)` adds the world-frame force `force`, in newtons, to the force accumulator of `body`. The next `step` of an e |
| [`applyForceAtPoint`](applyForceAtPoint.md) | function | `applyForceAtPoint(world, body, force, point)` adds a world-frame force in newtons at the world point `point`, and adds its moment `(point - |
| [`applyImpulse`](applyImpulse.md) | function | `applyImpulse(world, body, value, point?)` applies the world-frame impulse `value`, in N s, to a dynamic body and changes its velocity at th |
| [`applyRayWheel`](applyRayWheel.md) | function | `applyRayWheel(world, chassis, wheel)` computes the suspension and tyre force of one wheel with a ray, and adds it to the loads of the chass |
| [`applyTorque`](applyTorque.md) | function | `applyTorque(world, body, torque)` adds the world-frame torque `torque`, in N m, to the torque accumulator of `body`. The next `step` of an  |
| [`bodyHandles`](bodyHandles.md) | function | `bodyHandles(world)` returns a new array with the handle of each live body of `world`, in slot order. |
| [`BodyMassProperties`](BodyMassProperties.md) | interface | `interface BodyMassProperties` is the record that `getBodyMassProperties` returns. It holds the mass, the principal moments, and the world-f |
| [`box2DContactHooks`](box2DContactHooks.md) | function | `box2DContactHooks(world, options?)` returns step hooks that solve the contacts and joints of a 2-D world in the order that Box2D uses. Give |
| [`Box2DContactOptions`](Box2DContactOptions.md) | type | Live contact tuning. Joint recovery defaults to 60 Hz and damping ratio 2. Use the step's jointResponse map for individual overrides. |
| [`Box2DJointEvent`](Box2DJointEvent.md) | interface | Magnitudes sampled before removing the positional correction. |
| [`box2DJointEvents`](box2DJointEvents.md) | function | `box2DJointEvents(world, thresholds?)` returns the load of each joint in the last step of a 2-D world that used `box2DContactHooks`. |
| [`Box2DJointThreshold`](Box2DJointThreshold.md) | interface | Inclusive reaction thresholds in N and N m. |
| [`Box3DJointEvent`](Box3DJointEvent.md) | type | First qualifying compression load for an ordered spatial frame. |
| [`box3DJointEvents`](box3DJointEvents.md) | function | `box3DJointEvents(world, thresholds?, options?)` returns the load of each joint in the last step of a 3-D world that used the ordered joints |
| [`Box3DJointThreshold`](Box3DJointThreshold.md) | type | Inclusive spatial force and torque thresholds in N and N m. |
| [`CharacterAutostep`](CharacterAutostep.md) | interface | Step climbing controls for a character. |
| [`CharacterHit`](CharacterHit.md) | interface | Contact detected during character motion. |
| [`CharacterMove`](CharacterMove.md) | interface | Result of a character movement query. |
| [`CharacterOptions`](CharacterOptions.md) | interface | Settings for character motion and obstacle handling. |
| [`CharacterProposal`](CharacterProposal.md) | interface | Proposed character displacement before the move commits. |
| [`CharacterPush`](CharacterPush.md) | interface | A single impulse applied to a dynamic obstacle, in world coordinates. |
| [`CharacterPushOptions`](CharacterPushOptions.md) | interface | Parameters for a kinematic character that can push nearby dynamic obstacles. |
| [`clearPersistentLoad`](clearPersistentLoad.md) | function | `clearPersistentLoad(world, body, component?, wake?)` sets the persistent force, the persistent torque, or both to zero on a dynamic body. |
| [`ContactMaterial`](ContactMaterial.md) | type | The material value of a contact, combined from its colliders by the field's rule. |
| [`ContactResponse`](ContactResponse.md) | interface | Solver controls for contact stiffness, damping and restitution. |
| [`createRayVehicle`](createRayVehicle.md) | function | `createRayVehicle(world, chassis, options?)` creates a vehicle controller for a dynamic body of a 3-D world. Each wheel is a suspension ray  |
| [`effectiveMassAtPoint`](effectiveMassAtPoint.md) | function | `effectiveMassAtPoint(world, body, point, direction)` returns the mass in kg that an impulse along the world direction `direction` meets at  |
| [`explode`](explode.md) | function | `explode(world, center, radius, peakImpulse, occlusion?)` applies an outward impulse to each enabled dynamic body whose centre of mass is ne |
| [`ExplosionHit`](ExplosionHit.md) | interface | One shape impulse applied by {@link applyExplosion}. |
| [`ExplosionOptions`](ExplosionOptions.md) | interface | Options for {@link applyExplosion}. |
| [`getBodyMassProperties`](getBodyMassProperties.md) | function | `getBodyMassProperties(world, body)` returns a `BodyMassProperties` record: the mass, the principal moments, and the world-frame response of |
| [`getForce`](getForce.md) | function | Reads the pending one-step force accumulator, N (`[fx, fy]` in 2-D). |
| [`getPersistentLoad`](getPersistentLoad.md) | function | `getPersistentLoad(world, body)` returns `{ force, torque }`: copies of the persistent world-frame force, in N, and torque, in N m, of `body |
| [`getRayVehicleState`](getRayVehicleState.md) | function | `getRayVehicleState(car)` returns a copy of the settings and the rolling history of a ray vehicle, without the chassis handle. |
| [`getTorque`](getTorque.md) | function | Reads the pending one-step torque accumulator, N m (`[tz]` in 2-D). |
| [`IslandJob`](IslandJob.md) | interface | Structured-clone messages keep shared SolverBody references within a job. |
| [`IslandResult`](IslandResult.md) | interface | Result of partitioning the active dynamics into islands. |
| [`isSleeping`](isSleeping.md) | function | `isSleeping(world, body)` returns `true` when the body is asleep, and `false` if not. |
| [`JointResponse`](JointResponse.md) | interface | Per-step tuning of rigid joint constraints without modifying their drives. |
| [`LoadAdder`](LoadAdder.md) | type | Adds a load to a body's accumulator for the next step. |
| [`localPoint`](localPoint.md) | function | `localPoint(world, body, point)` transforms the world point `point` to the frame of `body`: `R^T (point - position)`. It returns a new array |
| [`localVector`](localVector.md) | function | Transform a world direction vector into the frame of a body (inverse rotation only). |
| [`moveCharacter`](moveCharacter.md) | function | Sweep and slide a convex character. Returns a proposal without mutating the world. |
| [`moveCharacterAndPush`](moveCharacterAndPush.md) | function | `moveCharacterAndPush(world, shape, position, displacement, options)` computes the path of a kinematic character, as `moveCharacter` does, a |
| [`NscContactOptions`](NscContactOptions.md) | interface | Per-step settings for non-smooth contact. Supply the same settings after restoring a snapshot. |
| [`NscJointOptions`](NscJointOptions.md) | interface | Scalar hard constraints sharing the contact iteration budget. Lock projects anchor error on A's moving marker and hinge tilt on quaternion c |
| [`PersistentLoad`](PersistentLoad.md) | interface | A world-space force in N and/or torque in N m held across simulation steps. |
| [`previewRayWheel`](previewRayWheel.md) | function | `previewRayWheel(world, chassis, wheel)` samples the suspension-ray contact of one wheel - compression, normal load and the total tyre force |
| [`RayVehicle`](RayVehicle.md) | interface | *Unverified: no doc comment* |
| [`RayVehicleContact`](RayVehicleContact.md) | interface | *Unverified: no doc comment* |
| [`RayVehicleOptions`](RayVehicleOptions.md) | interface | *Unverified: no doc comment* |
| [`RayVehicleState`](RayVehicleState.md) | interface | *Unverified: no doc comment* |
| [`RayVehicleWheel`](RayVehicleWheel.md) | interface | *Unverified: no doc comment* |
| [`RayVehicleWheelOptions`](RayVehicleWheelOptions.md) | interface | *Unverified: no doc comment* |
| [`RayWheel`](RayWheel.md) | interface | Wheel modeled with a suspension ray. |
| [`resetForces`](resetForces.md) | function | Clears the pending one-step force accumulator on `body`. |
| [`resetTorques`](resetTorques.md) | function | Clears the pending one-step torque accumulator on `body`. |
| [`setPersistentLoad`](setPersistentLoad.md) | function | `setPersistentLoad(world, body, load, wake?)` replaces the persistent force and torque of a dynamic body. Each later `step` applies them whi |
| [`setRayVehicleState`](setRayVehicleState.md) | function | `setRayVehicleState(car, state)` replaces the settings and the rolling history of a ray vehicle with a record from `getRayVehicleState`. The |
| [`setRayVehicleWheel`](setRayVehicleWheel.md) | function | `setRayVehicleWheel(car, index, changes)` changes settings of one wheel of a ray vehicle. The rolling angle of the wheel stays. |
| [`solveCharacterCollisionImpulses`](solveCharacterCollisionImpulses.md) | function | `solveCharacterCollisionImpulses(world, move, velocity, mass)` applies impulses to the dynamic bodies that a character hit in `move`, and re |
| [`SolvedContact`](SolvedContact.md) | interface | Contact data after the constraint solve. |
| [`solveIslandJob`](solveIslandJob.md) | function | Worker entry point. Operates on an isolated copy of the job's constraint graph. |
| [`StepHooks`](StepHooks.md) | interface | Callbacks for the phases of a simulation step. |
| [`StepProfile`](StepProfile.md) | interface | Optional wall-clock diagnostics. Durations are in milliseconds, outside the snapshot. |
| [`updateRayVehicle`](updateRayVehicle.md) | function | `updateRayVehicle(world, car, dt, filter?)` casts the wheel rays, applies the suspension, drive, brake and side impulses to the chassis, and |
| [`velocityAtLocalPoint`](velocityAtLocalPoint.md) | function | Linear velocity in world space of a material point given in body-local coordinates, v + ω × (R · local). |
| [`velocityAtPoint`](velocityAtPoint.md) | function | `velocityAtPoint(world, body, point)` returns the world velocity, in m/s, of the material point of `body` at the world point `point`: `v + w |
| [`wakeBody`](wakeBody.md) | function | `wakeBody(world, body)` wakes a sleeping body and starts its sleep timer again. |
| [`WheelContact`](WheelContact.md) | interface | Contact detected along a wheel ray. |
| [`worldPoint`](worldPoint.md) | function | `worldPoint(world, body, local)` transforms the point `local` from the frame of `body` to world coordinates: `position + R local`. It return |
| [`worldVector`](worldVector.md) | function | Transform a direction vector from body coordinates to world coordinates (rotation only). |

<!-- END GENERATED -->
