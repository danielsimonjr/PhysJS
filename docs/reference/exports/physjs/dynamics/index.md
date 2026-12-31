[PhysJS Reference](../../index.md) / Dynamics

# Dynamics

<!-- BEGIN GENERATED (api-docs-gen) -->

68 public exports in category **Dynamics**.

| Export | Kind | Description |
| --- | --- | --- |
| [`addPersistentLoad`](addPersistentLoad.md) | function | `addPersistentLoad(world, body, load, wake?)` sums a world-frame load — a force in newtons (N) and/or a torque in newton metres (N m) — into |
| [`addRayVehicleWheel`](addRayVehicleWheel.md) | function | `addRayVehicleWheel(car, options)` validates one ray-vehicle wheel, appends it to `car.wheels` at zero rolling angle and returns its zero-ba |
| [`applyAngularImpulse`](applyAngularImpulse.md) | function | `applyAngularImpulse(world, body, value)` adds an angular impulse to the dynamic body that `body` names and changes its angular velocity imm |
| [`applyBuoyancy`](applyBuoyancy.md) | function | `applyBuoyancy(world, body, point, density, volume)` applies the hydrostatic force `F = -rho * V * g` in newtons (N) at the world point `poi |
| [`applyDrag`](applyDrag.md) | function | `applyDrag(world, body, point, flow, density, area, coefficient)` applies the quadratic fluid drag `F = 0.5 * rho * A * Cd * \|v\| * v` in n |
| [`applyForce`](applyForce.md) | function | Accumulates a world-frame force in newtons ([fx, fy] in 2-D or [fx, fy, fz] in 3-D) through a body's centre of mass for the next simulation  |
| [`applyForceAtPoint`](applyForceAtPoint.md) | function | `applyForceAtPoint(world, body, force, point)` applies the world-frame force `force` (N) at the world-space point `point` (m) on `body`, acc |
| [`applyImpulse`](applyImpulse.md) | function | `applyImpulse(world, body, value, point?)` applies an instantaneous impulse in newton seconds (N s) to the body that `handle` names, through |
| [`applyRayWheel`](applyRayWheel.md) | function | `applyRayWheel(world, chassis, wheel)` applies a ray-cast wheel's spring-damper suspension load and friction-limited tyre forces to a dynami |
| [`applyTorque`](applyTorque.md) | function | `applyTorque(world, handle, load)` adds a world-frame torque in newton metres (N m) to the accumulator of the body that `handle` names; `ste |
| [`bodyHandles`](bodyHandles.md) | function | `bodyHandles(world)` returns one handle for every live body in the world, in slot order, as a fresh array. Paused bodies stay listed; remove |
| [`BodyMassProperties`](BodyMassProperties.md) | interface | `BodyMassProperties` is the detached snapshot of a body's mass, principal moments of inertia and impulse response, including axis locks, tha |
| [`box2DContactHooks`](box2DContactHooks.md) | function | `box2DContactHooks(world, options?)` builds the step hooks that give a 2-D world the Box2D contact schedule: one ordered compression sweep f |
| [`Box2DContactOptions`](Box2DContactOptions.md) | type | Live contact tuning. Joint recovery defaults to 60 Hz and damping ratio 2. Use the step's jointResponse map for individual overrides. |
| [`Box2DJointEvent`](Box2DJointEvent.md) | interface | Magnitudes sampled before removing the positional correction. |
| [`box2DJointEvents`](box2DJointEvents.md) | function | `box2DJointEvents(world, thresholds?)` reads, without consuming them, the per-joint joint loads sampled before relaxation in the most recent |
| [`Box2DJointThreshold`](Box2DJointThreshold.md) | interface | Inclusive reaction thresholds in N and N m. |
| [`Box3DJointEvent`](Box3DJointEvent.md) | type | First qualifying compression load for an ordered spatial frame. |
| [`box3DJointEvents`](box3DJointEvents.md) | function | `box3DJointEvents(world, thresholds?, options?)` reads, without consuming them, the per-joint compression loads sampled before relaxation in |
| [`Box3DJointThreshold`](Box3DJointThreshold.md) | type | Inclusive spatial force and torque thresholds in N and N m. |
| [`CharacterAutostep`](CharacterAutostep.md) | interface | Step climbing controls for a character. |
| [`CharacterHit`](CharacterHit.md) | interface | Contact detected during character motion. |
| [`CharacterMove`](CharacterMove.md) | interface | Result of a character movement query. |
| [`CharacterOptions`](CharacterOptions.md) | interface | Settings for character motion and obstacle handling. |
| [`CharacterProposal`](CharacterProposal.md) | interface | Proposed character displacement before the move commits. |
| [`CharacterPush`](CharacterPush.md) | interface | A single impulse applied to a dynamic obstacle, in world coordinates. |
| [`CharacterPushOptions`](CharacterPushOptions.md) | interface | Parameters for a kinematic character that can push nearby dynamic obstacles. |
| [`clearPersistentLoad`](clearPersistentLoad.md) | function | `clearPersistentLoad(world, body, component?, wake?)` sets the held persistent load's `component` — `'force'`, `'torque'` or `'both'` by def |
| [`ContactMaterial`](ContactMaterial.md) | type | The material value of a contact, combined from its colliders by the field's rule. |
| [`ContactResponse`](ContactResponse.md) | interface | Solver controls for contact stiffness, damping and restitution. |
| [`createRayVehicle`](createRayVehicle.md) | function | `createRayVehicle(world, chassis, options?)` attaches an impulse-based ray-cast vehicle controller to an existing dynamic 3-D body and retur |
| [`effectiveMassAtPoint`](effectiveMassAtPoint.md) | function | `effectiveMassAtPoint(world, body, point, direction)` returns the mass in kg that an impulse along the world `direction` meets at the world  |
| [`explode`](explode.md) | function | `explode(world, center, radius, peakImpulse, occlusion?)` applies an instantaneous radial impulse to every dynamic body within `radius` metr |
| [`getBodyMassProperties`](getBodyMassProperties.md) | function | `getBodyMassProperties(world, body)` returns a detached snapshot of a body's mass, principal moments of inertia and world-space impulse resp |
| [`getPersistentLoad`](getPersistentLoad.md) | function | `getPersistentLoad(world, body)` reads the persistent load a body holds — the world-frame force in newtons (N) and torque in newton metres ( |
| [`getRayVehicleState`](getRayVehicleState.md) | function | `getRayVehicleState(car)` returns a validated, self-contained copy of a ray-vehicle controller state — axes, signed speed (m/s) and every wh |
| [`IslandJob`](IslandJob.md) | interface | Structured-clone messages keep shared SolverBody references within a job. |
| [`IslandResult`](IslandResult.md) | interface | Result of partitioning the active dynamics into islands. |
| [`isSleeping`](isSleeping.md) | function | `isSleeping(world, body)` reports whether a body is asleep: `true` when its speed stayed under the solver thresholds (`sleepLinearSpeed`, `s |
| [`JointResponse`](JointResponse.md) | interface | Per-step tuning of rigid joint constraints without modifying their drives. |
| [`LoadAdder`](LoadAdder.md) | type | Adds a load to a body's accumulator for the next step. |
| [`localPoint`](localPoint.md) | function | `localPoint(world, body, point)` maps one world point, in metres, into the frame of the body that the handle names, returning `local = R^-1  |
| [`moveCharacter`](moveCharacter.md) | function | Sweep and slide a convex character. Returns a proposal without mutating the world. |
| [`moveCharacterAndPush`](moveCharacterAndPush.md) | function | `moveCharacterAndPush(world, shape, position, displacement, options)` sweeps a convex character shape from `position` through `displacement` |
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
| [`setPersistentLoad`](setPersistentLoad.md) | function | `setPersistentLoad(world, body, load, wake?)` replaces the world-frame load a body holds across simulation steps — a force in newtons (N) an |
| [`setRayVehicleState`](setRayVehicleState.md) | function | `setRayVehicleState(car, state)` restores a validated, self-contained controller state — axes, signed speed (m/s), `controllerConvention` an |
| [`setRayVehicleWheel`](setRayVehicleWheel.md) | function | `setRayVehicleWheel(car, index, changes)` validates `changes` merged over the current options of wheel `index` and replaces the wheel's sett |
| [`solveCharacterCollisionImpulses`](solveCharacterCollisionImpulses.md) | function | `solveCharacterCollisionImpulses(world, move, velocity, mass)` applies frictionless, inelastic impulses (kg·m/s) to every dynamic body hit b |
| [`SolvedContact`](SolvedContact.md) | interface | Contact data after the constraint solve. |
| [`solveIslandJob`](solveIslandJob.md) | function | Worker entry point. Operates on an isolated copy of the job's constraint graph. |
| [`StepHooks`](StepHooks.md) | interface | Callbacks for the phases of a simulation step. |
| [`StepProfile`](StepProfile.md) | interface | Optional wall-clock diagnostics. Durations are in milliseconds, outside the snapshot. |
| [`updateRayVehicle`](updateRayVehicle.md) | function | `updateRayVehicle(world, car, dt, filter?)` casts one suspension ray per wheel from the chassis, applies the suspension and tyre impulses to |
| [`velocityAtPoint`](velocityAtPoint.md) | function | `velocityAtPoint(world, body, point)` returns the world-space velocity in m/s of a material point rigidly attached to the body at the world  |
| [`wakeBody`](wakeBody.md) | function | `wakeBody(world, body)` wakes the body that `handle` names: if it slept, the asleep flag clears and a `wake` event is queued, and in every c |
| [`WheelContact`](WheelContact.md) | interface | Contact detected along a wheel ray. |
| [`worldPoint`](worldPoint.md) | function | `worldPoint(world, body, local)` maps one point from the body-local frame of the body that the handle names into world coordinates, in metre |

<!-- END GENERATED -->
