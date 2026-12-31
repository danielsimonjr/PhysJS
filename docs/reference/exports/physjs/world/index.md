[PhysJS Reference](../../index.md) / World

# World

<!-- BEGIN GENERATED (api-docs-gen) -->

127 public exports in category **World**.

| Export | Kind | Description |
| --- | --- | --- |
| [`ActiveContact`](ActiveContact.md) | interface | Contact pair and solver data from the last detection pass. |
| [`addBody`](addBody.md) | function | `addBody(world, descriptor)` checks the whole descriptor first, allocates one body slot of the given type, writes every body field (the give |
| [`addChain`](addChain.md) | function | `addChain(world, body, vertices, options?)` attaches an open polyline or a closed loop of one-sided `segment2d` colliders to a body in body- |
| [`addCollider`](addCollider.md) | function | `addCollider(world, body, descriptor)` validates one `ColliderDescriptor` in full, attaches the shape to the body, updates its mass picture, |
| [`addColliders`](addColliders.md) | function | `addColliders(world, body, descriptors)` validates every descriptor first, then attaches the whole batch to one body atomically, aggregates  |
| [`addVoxelGrid`](addVoxelGrid.md) | function | Attach a sparse grid. Duplicate input cells count once. Ordinary compound mass constraints apply, including after changes to the occupied ce |
| [`AttachedChainOptions`](AttachedChainOptions.md) | interface | Options for a chain attached to a body. |
| [`AxisLocks`](AxisLocks.md) | interface | Restrictions on body motion by axis. |
| [`bodyCount`](bodyCount.md) | function | `bodyCount(world)` returns the number of live bodies in the world: every body slot allocated by `addBody` (or by soft-body creation, which a |
| [`BodyMoveEvent`](BodyMoveEvent.md) | interface | Final pose and sleep transition of a body in a rigid step. |
| [`ChainMaterial`](ChainMaterial.md) | type | Material properties shared by chain segments. |
| [`ChainTopology`](ChainTopology.md) | interface | Connectivity of the segments in a chain. |
| [`checksum`](checksum.md) | function | `checksum(world)` compresses the world's snapshot bytes into a 32-bit FNV-1a hash and returns it as 8 lowercase hex digits. Equal world stat |
| [`ColliderPoseEdit`](ColliderPoseEdit.md) | interface | *Unverified: no doc comment* |
| [`ColliderShapeEdit`](ColliderShapeEdit.md) | type | Replace geometry while retaining the handle, owner, material and interaction settings. Omit offset or rotation to keep that component of the |
| [`combineVoxelStates`](combineVoxelStates.md) | function | `combineVoxelStates(world, a, b, shift?)` joins two live voxel grids as lattice neighbors: it validates one shared `voxelSize` and a whole-c |
| [`ContinuousImpact`](ContinuousImpact.md) | interface | Contact manifold with the time of first contact in the interval. |
| [`ContinuousOptions`](ContinuousOptions.md) | interface | Controls for continuous collision detection. |
| [`createParallelStepper`](createParallelStepper.md) | function | Advance a private trial. Publish only once all worker results have been validated. |
| [`createWorld`](createWorld.md) | function | Creates an empty PhysJS simulation world, resolving dimensions, gravity, integrator, and solver settings against package defaults and MathTS |
| [`detachVoxelNeighbors`](detachVoxelNeighbors.md) | function | `detachVoxelNeighbors(world, body)` drops every voxel link that points from a grid on another body to a grid on `body`: the handle leaves th |
| [`drainEvents`](drainEvents.md) | function | `drainEvents(world)` returns the events that completed steps queued in `world.events`, oldest first, and clears the queue. |
| [`FieldGetter`](FieldGetter.md) | interface | Reads one body field, into `out` when given (allocation-free) or a new array. |
| [`FieldSetter`](FieldSetter.md) | type | Sets one body field after checking it against its `BODY_FIELDS` row, and wakes the body. |
| [`getAdditionalMass`](getAdditionalMass.md) | function | `getAdditionalMass(world, body)` reads the mass added on top of the collider-derived mass of the body that `handle` names: a number in kilog |
| [`getAngularVelocity`](getAngularVelocity.md) | function | `getAngularVelocity(world, body, out?)` reads a body's world-frame angular velocity in rad/s: a three-component vector `[wx, wy, wz]` in 3-D |
| [`getAxisLocks`](getAxisLocks.md) | function | `getAxisLocks(world, body)` reads a copy of the body's world-axis motion locks as `Required<AxisLocks>`; a body with no stored lock record r |
| [`getBodyChains`](getBodyChains.md) | function | `getBodyChains(world, body)` lists the handles of the one-sided chains attached to a body, in the order they were attached. |
| [`getBodyContacts`](getBodyContacts.md) | function | `getBodyContacts(world, body)` lists the non-sensor contact pairs of one body accepted by the last detection pass, each with its solver pair |
| [`getBodyMassFrame`](getBodyMassFrame.md) | function | `getBodyMassFrame(world, body)` returns the pose of the solver's centre-of-mass, principal-axis frame expressed in the body's original (auth |
| [`getBodyOriginPose`](getBodyOriginPose.md) | function | `getBodyOriginPose(world, body)` returns the world pose of the body's original (authored) frame: `position` in m and `rotation` as `[angle]` |
| [`getBodySolverOptions`](getBodySolverOptions.md) | function | `getBodySolverOptions(world, body)` returns the fully resolved per-body solver options for the body that `body` names as a fresh `Required<B |
| [`getBodyType`](getBodyType.md) | function | `getBodyType(world, handle)` returns the name of the body's motion-model type: one of `'static'`, `'dynamic'`, `'kinematic-position'` or `'k |
| [`getBodyVoxelGrids`](getBodyVoxelGrids.md) | function | `getBodyVoxelGrids(world, body)` returns the handles of every voxel grid attached to `body`, in ascending creation order, or `[]` when the b |
| [`getChain`](getChain.md) | function | `getChain(world, handle)` returns an independent copy of the chain's topology record, or `undefined` when the handle is not live in the worl |
| [`getChainMaterial`](getChainMaterial.md) | function | `getChainMaterial(world, handle, index)` returns the current material coefficients of one chain segment as a `Required<ChainMaterial>`: a fr |
| [`getChainSegments`](getChainSegments.md) | function | `getChainSegments(world, handle)` lists the collider handles of a live chain in segment order. |
| [`getCollider`](getCollider.md) | function | `getCollider(world, handle)` returns the live stored `ColliderRecord` for a collider handle, or `undefined` when the handle is not live; it  |
| [`getColliderContacts`](getColliderContacts.md) | function | `getColliderContacts(world, collider)` lists the non-sensor contact pairs of one live collider accepted by the last detection pass, each wit |
| [`getColliderContactSkin`](getColliderContactSkin.md) | function | `getColliderContactSkin(world, handle)` returns the collider's stored contact skin in metres, the outward stand-off that pads force-producin |
| [`getColliderPlacement`](getColliderPlacement.md) | function | `getColliderPlacement(world, handle)` returns `{ offset, rotation }`: the collider's placement in the body's original (authored) frame, with |
| [`getColliderPose`](getColliderPose.md) | function | `getColliderPose(world, handle)` returns a detached world-space shape and transform for direct geometry queries: the validated shape copy, t |
| [`getKinematicMotion`](getKinematicMotion.md) | function | `getKinematicMotion(world, body, point?)` reads the world-frame velocity a `kinematic-position` body had while applying its last kinematic-o |
| [`getLinearVelocity`](getLinearVelocity.md) | function | `getLinearVelocity(world, body, out?)` reads a body's world-frame linear velocity in m/s: a three-component vector `[vx, vy, vz]` in 3-D, or |
| [`getMass`](getMass.md) | function | `getMass(world, handle)` returns the body's mass in kg, read straight from the live mass column: the descriptor or collider-derived value fo |
| [`getNextBodyOriginPose`](getNextBodyOriginPose.md) | function | `getNextBodyOriginPose(world, body)` returns the world pose the authored origin frame of a `kinematic-position` body will have at the end of |
| [`getParentChain`](getParentChain.md) | function | `getParentChain(world, segment)` returns the handle of the chain that owns the segment collider, or `undefined` when the collider is not liv |
| [`getParentVoxelGrid`](getParentVoxelGrid.md) | function | `getParentVoxelGrid(world, collider)` returns the `VoxelGridHandle` of the voxel grid that owns `collider`, or `undefined`; it is a pure rea |
| [`getPosition`](getPosition.md) | function | `getPosition(world, handle, out?)` reads the world-frame position of the body that `handle` names, in metres: `[x, y]` in a 2-D world, `[x,  |
| [`getRotation`](getRotation.md) | function | Orientation: a unit quaternion `[w, x, y, z]`; `[angle]` about +z in a 2-D world. |
| [`getSensorOverlaps`](getSensorOverlaps.md) | function | `getSensorOverlaps(world, sensor)` lists the visitors (live colliders) a sensor collider was overlapping in the last detection pass, as coll |
| [`getVoxel`](getVoxel.md) | function | `getVoxel(world, id, cell)` reports whether the integer cell `cell` is occupied in the live voxel grid `id` of `world`, returning `true` for |
| [`getVoxelColliders`](getVoxelColliders.md) | function | `getVoxelColliders(world, id)` lists the packed collider handles of the live voxel grid `id` in packing order as an independent array copy;  |
| [`getVoxelGrid`](getVoxelGrid.md) | function | `getVoxelGrid(world, id)` returns an independent deep copy of the `VoxelGridRecord` stored for voxel grid `id`, or `undefined` when `id` is  |
| [`hasBody`](hasBody.md) | function | `hasBody(world, handle)` returns whether `handle` names a live body of `world`: `true` when the handle resolves to an allocated, not-yet-rel |
| [`hasChain`](hasChain.md) | function | `hasChain(world, handle)` reports whether a chain handle is live in a world: `true` only while a chain attached with that handle is still pr |
| [`isBodyEnabled`](isBodyEnabled.md) | function | `isBodyEnabled(world, body)` returns whether the body participates in simulation: it tests only the world's disabled set, holding the handle |
| [`KinematicOriginTarget`](KinematicOriginTarget.md) | interface | *Unverified: no doc comment* |
| [`linkVoxelSurfaces`](linkVoxelSurfaces.md) | function | `linkVoxelSurfaces(world, a, b)` links two live voxel grids as surface neighbors across a touching-face seam: it records each grid in the ot |
| [`MAX_BODIES`](MAX_BODIES.md) | const | Most body slots one world can hold. |
| [`ParallelOptions`](ParallelOptions.md) | interface | Scheduling controls for a parallel solve. |
| [`PhysicsJob`](PhysicsJob.md) | type | Work assigned to a parallel physics worker. |
| [`PhysicsResult`](PhysicsResult.md) | type | Result returned by a physics worker. |
| [`principalCompound`](principalCompound.md) | function | `principalCompound(world, descriptors)` fits a centre-of-mass, principal-axis frame to a list of authored `ColliderDescriptor` parts, return |
| [`PrincipalCompound`](PrincipalCompound-interface-2.md) | interface | `principalCompound(world, descriptors)` fits a centre-of-mass, principal-axis frame to a list of authored `ColliderDescriptor` parts, return |
| [`querySensorOverlaps`](querySensorOverlaps.md) | function | `querySensorOverlaps(world, sensor, filter?, options?)` re-tests a sensor collider against the live colliders at their current poses and ret |
| [`realignVoxelStates`](realignVoxelStates.md) | function | `realignVoxelStates(world, a, b)` adopts the current relative origin offset of two lattice-linked voxel grids on distinct bodies as their st |
| [`removeBody`](removeBody.md) | function | `removeBody(world, handle)` deletes a live body and every registry entry stored under its handle, then releases the body's slot and bumps it |
| [`removeChain`](removeChain.md) | function | `removeChain(world, handle)` detaches the chain named by `handle`: every `segment2d` collider the chain owns is removed from the world and t |
| [`removeCollider`](removeCollider.md) | function | `removeCollider(world, handle)` detaches one collider from its body, re-aggregates the body's compound mass picture first, and retires the c |
| [`removeColliders`](removeColliders.md) | function | `removeColliders(world, handles)` detaches every named collider in one atomic pass: it validates all handles, re-aggregates the mass of each |
| [`removeVoxelGrid`](removeVoxelGrid.md) | function | `removeVoxelGrid(world, id)` deletes the voxel grid minted by `addVoxelGrid`, retires every collider the grid packed, and detaches its coupl |
| [`restore`](restore.md) | function | Puts `world` back into the state recorded by `snapshot`. Throws a `RangeError` for a snapshot of another format, body layout, dimension or i |
| [`RigidStepReport`](RigidStepReport.md) | interface | Body motion and event data from one rigid step. |
| [`runPhysicsJob`](runPhysicsJob.md) | function | `runPhysicsJob(job)` routes one physics worker job by shape: a job carrying `pairs` is solved as contact generation, any other job as an isl |
| [`separateVoxelStates`](separateVoxelStates.md) | function | `separateVoxelStates(world, a, b)` removes the neighbor coupling between two voxel grids: both records stop listing each other, the stored r |
| [`setActiveCollisionTypes`](setActiveCollisionTypes.md) | function | `setActiveCollisionTypes(world, handle, mask)` replaces the body-type pairs a collider accepts with an explicit mask from `ActiveCollisionTy |
| [`setActiveEvents`](setActiveEvents.md) | function | `setActiveEvents(world, handle, mask)` replaces the collision and force event subscriptions of one collider with a mask from `ActiveEvents`, |
| [`setActiveHooks`](setActiveHooks.md) | function | `setActiveHooks(world, handle, mask)` sets the pair-filter subscription mask of one collider — which `ActiveHooks` decision callbacks the co |
| [`setAdditionalMass`](setAdditionalMass.md) | function | `setAdditionalMass(world, body, value)` adds ballast mass (kg) on top of the collider-derived mass of the body that `body` names: a number s |
| [`setAngularVelocity`](setAngularVelocity.md) | function | `setAngularVelocity(world, handle, value)` sets the world-frame angular velocity of the body that `handle` names, in radians per second (rad |
| [`setAxisLocks`](setAxisLocks.md) | function | `setAxisLocks(world, body, locks)` replaces every world-axis motion lock of a dynamic body with `locks`, clearing any omitted axes, and imme |
| [`setBodyEnabled`](setBodyEnabled.md) | function | `setBodyEnabled(world, body, enabled)` pauses one rigid body when `enabled` is `false` and resumes it when `true`, keeping the body, its col |
| [`setBodyOriginPose`](setBodyOriginPose.md) | function | Move the original body frame as a unit, keeping both world velocities. |
| [`setBodySolverOptions`](setBodySolverOptions.md) | function | `setBodySolverOptions(world, body, options)` merges per-body solver overrides for a dynamic body on top of the world solver settings: omitte |
| [`setBodyType`](setBodyType.md) | function | `setBodyType(world, body, type)` changes the motion model of the body that `handle` names to `type` and rewrites the derived state that the  |
| [`setChainMaterial`](setChainMaterial.md) | function | `setChainMaterial(world, handle, material, index?)` patches material coefficients on one chain segment by `index`, or on every segment of th |
| [`setChainVertices`](setChainVertices.md) | function | Replace any number of vertices. Handles and collider settings follow segment indices. Extra segments inherit the final segment's settings. |
| [`setColliderContactSkin`](setColliderContactSkin.md) | function | `setColliderContactSkin(world, handle, distance)` sets the collider's contact skin, the physical stand-off in metres that pads its force-pro |
| [`setColliderEnabled`](setColliderEnabled.md) | function | `setColliderEnabled(world, handle, enabled)` shows or hides one collider from contacts, sensors, wake lists and queries while keeping its st |
| [`setColliderEventThresholds`](setColliderEventThresholds.md) | function | `setColliderEventThresholds(world, handle, settings)` replaces the `hitSpeedThreshold` (m/s) and `contactForceThreshold` (N) contact thresho |
| [`setColliderMass`](setColliderMass.md) | function | Override a solid collider's mass. A number derives inertia from its geometry. An object supplies the local centroid and principal moments as |
| [`setColliderMaterial`](setColliderMaterial.md) | function | Change a single collider's material without recreating its handle. |
| [`setColliderPoses`](setColliderPoses.md) | function | `setColliderPoses(world, edits)` moves several live colliders in one atomic batch while retaining every shape: each edit is a `{ handle, spa |
| [`setColliderShape`](setColliderShape.md) | function | Replace just the shape of a live collider, preserving its local pose. |
| [`setColliderShapes`](setColliderShapes.md) | function | Change multiple shapes atomically, validating the final balance of each affected body. Pair event history survives until the next step. |
| [`setCollisionGroups`](setCollisionGroups.md) | function | `setCollisionGroups(world, handle, value)` replaces the `collisionGroups` masks of one live collider with the validated `{ membership, filte |
| [`setDamping`](setDamping.md) | function | `setDamping(world, body, linear, angular)` sets the linear and angular damping coefficients of the body that `body` names, in units of 1/s,  |
| [`setDensity`](setDensity.md) | function | `setDensity(world, handle, density)` changes one collider's density in place: it rescales or rebuilds the collider's mass, inertia and the o |
| [`setGravity`](setGravity.md) | function | `setGravity(world, gravity, wake?)` replaces the world's uniform gravity vector, a world-frame acceleration in m/s^2, and by default wakes e |
| [`setGravityScale`](setGravityScale.md) | function | `setGravityScale(world, body, scale)` sets a per-body multiplier on the world gravity: every step accelerates a dynamic body by `gravity * s |
| [`setKinematicOriginTarget`](setKinematicOriginTarget.md) | function | `setKinematicOriginTarget(world, body, edit)` queues a change to the pending pose of a `kinematic-position` body's authored origin — absolut |
| [`setKinematicTarget`](setKinematicTarget.md) | function | `setKinematicTarget(world, body, position, rotation?)` queues the pose a `kinematic-position` body must reach during the next step: during t |
| [`setLinearVelocity`](setLinearVelocity.md) | function | `setLinearVelocity(world, handle, value)` sets the world-frame linear velocity of the body `handle` names in m/s; the write takes effect at  |
| [`setMassProperties`](setMassProperties.md) | function | `setMassProperties(world, body, mass, inertia)` writes an explicit mass in kg and principal inertia in kg m^2 onto a dynamic body, overridin |
| [`setMaterialRules`](setMaterialRules.md) | function | `setMaterialRules(world, handle, rules)` installs per-coefficient combination rules on one collider, replacing every rule it carried, so con |
| [`setPosition`](setPosition.md) | function | `setPosition(world, handle, value)` teleports the body that `handle` names to the world position `value` in metres, waking it if it sleeps a |
| [`setRotation`](setRotation.md) | function | `setRotation(world, handle, value)` sets the orientation of the body `handle` names: a unit quaternion `[w, x, y, z]` in a 3-D world or an a |
| [`setSensor`](setSensor.md) | function | Switch between contact and sensor events at the next step. |
| [`setSolverGroups`](setSolverGroups.md) | function | `setSolverGroups(world, handle, value)` replaces the `solverGroups` masks of one live collider with the validated `{ membership, filter }` r |
| [`setSurfaceVelocity`](setSurfaceVelocity.md) | function | `setSurfaceVelocity(world, handle, velocity)` writes a collider's conveyor-belt surface velocity, in metres per second, expressed in the col |
| [`setVoxel`](setVoxel.md) | function | `setVoxel(world, id, cell, filled)` sets one cell of a live voxel grid and rebuilds the grid's collision representation before the call retu |
| [`setVoxelGridSettings`](setVoxelGridSettings.md) | function | `setVoxelGridSettings(world, id, patch)` merges `patch` into the shared material and interaction settings of a live voxel grid, validates th |
| [`setVoxels`](setVoxels.md) | function | `setVoxels(world, id, edits)` applies an atomic batch of occupancy edits to a live voxel grid: each edit sets one grid cell to filled or emp |
| [`sleepBody`](sleepBody.md) | function | `sleepBody(world, body)` puts the dynamic body `body` names to sleep immediately: it zeroes the body's velocities and load accumulators, mar |
| [`snapshot`](snapshot.md) | function | `snapshot(world)` encodes the complete current state of `world` into a byte buffer and returns it as an independently owned `ArrayBuffer`. |
| [`SNAPSHOT_FORMAT`](SNAPSHOT_FORMAT.md) | const | Snapshot format version; bump it when the encoding or the world shape changes. |
| [`SolverReport`](SolverReport.md) | interface | Measurements from the constraint solver. |
| [`SolverWorker`](SolverWorker.md) | type | A dedicated Worker or MessagePort using either web or Node messaging. |
| [`spliceChainVertices`](spliceChainVertices.md) | function | `spliceChainVertices(world, handle, start, deleteCount, inserted?)` deletes `deleteCount` body-local vertices of an attached chain from inde |
| [`step`](step.md) | function | `step(world, dt, hooks?)` advances the world by one time step of `dt` seconds: the integrator's velocity phase applies gravity, loads and da |
| [`stepContinuous`](stepContinuous.md) | function | Adaptive translational and rotational CCD with deterministic substeps. Each accepted substep counts in world.steps. |
| [`stepWithReports`](stepWithReports.md) | function | Run a rigid step and copy the frame's notifications. Pass a WASM or worker stepper as the third argument to collect the same information on  |
| [`VoxelData`](VoxelData.md) | type | Rows and packed integers are grid indices. Packed floats are sample points relative to the grid origin, converted by flooring each coordinat |
| [`VoxelEdit`](VoxelEdit.md) | interface | Change to one cell of a voxel grid. |
| [`VoxelOptions`](VoxelOptions.md) | interface | Settings for a grid of voxel colliders. |
| [`voxels`](voxels.md) | function | `voxels(data, voxelSize, options?)` packs a sparse voxel occupancy into plain solid collider descriptors: contiguous cells merge into one `r |

<!-- END GENERATED -->
