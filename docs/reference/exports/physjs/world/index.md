[PhysJS Reference](../../index.md) / World

# World

<!-- BEGIN GENERATED (api-docs-gen) -->

157 public exports in category **World**.

| Export | Kind | Description |
| --- | --- | --- |
| [`ActiveContact`](ActiveContact.md) | interface | Contact pair and solver data from the last detection pass. |
| [`addBody`](addBody.md) | function | `addBody(world, descriptor)` adds a rigid body to `world` and returns its handle. |
| [`addChain`](addChain.md) | function | `addChain(world, body, vertices, options?)` attaches a one-sided polyline to `body` in a 2-D world and returns a chain handle. Each edge bec |
| [`addCollider`](addCollider.md) | function | `addCollider(world, body, descriptor, options?)` attaches one collision shape to `body` and returns the handle of the new collider. |
| [`addColliders`](addColliders.md) | function | `addColliders(world, body, descriptors, options?)` attaches a list of shapes to `body` in one operation and returns their handles in the sam |
| [`addHeightfield`](addHeightfield.md) | function | Attach a live editable 2D or 3D heightfield to `body`. In 2D worlds pass a 1D height array (`NumericInput`); in 3D worlds pass row-major `Nu |
| [`addVoxelGrid`](addVoxelGrid.md) | function | Attach a sparse grid. Duplicate input cells count once. Ordinary compound mass constraints apply, including after changes to the occupied ce |
| [`applyMassFromShapes`](applyMassFromShapes.md) | function | Recompute a body's mass properties (and automatic mass frame, if enabled) from its attached colliders. |
| [`AttachedChainOptions`](AttachedChainOptions.md) | interface | Options for a chain attached to a body. |
| [`AxisLocks`](AxisLocks.md) | interface | Restrictions on body motion by axis. |
| [`bodyCount`](bodyCount.md) | function | `bodyCount(world)` returns the number of live bodies in `world`. |
| [`BodyMoveEvent`](BodyMoveEvent.md) | interface | Final pose and sleep transition of a body in a rigid step. |
| [`BodySensorOverlap`](BodySensorOverlap.md) | interface | Active sensor overlap pair involving a queried body. |
| [`ChainMaterial`](ChainMaterial.md) | type | Material properties shared by chain segments. |
| [`ChainTopology`](ChainTopology.md) | interface | Connectivity of the segments in a chain. |
| [`checksum`](checksum.md) | function | `checksum(world)` returns a 32-bit FNV-1a hash of the physical state of `world`, as a string of 8 hexadecimal digits. |
| [`colliderHandles`](colliderHandles.md) | function | List all live collider handles in the world, in insertion order. |
| [`ColliderPoseEdit`](ColliderPoseEdit.md) | interface | *Unverified: no doc comment* |
| [`ColliderShapeEdit`](ColliderShapeEdit.md) | type | Replace geometry while retaining the handle, owner, material and interaction settings. Omit offset or rotation to keep that component of the |
| [`combineVoxelStates`](combineVoxelStates.md) | function | `combineVoxelStates(world, a, b, shift?)` links two voxel grids that share one lattice, so that bodies move over the seam between them witho |
| [`ContinuousImpact`](ContinuousImpact.md) | interface | Contact manifold with the time of first contact in the interval. |
| [`ContinuousOptions`](ContinuousOptions.md) | interface | Controls for continuous collision detection. |
| [`createParallelStepper`](createParallelStepper.md) | function | Advance a private trial. Publish only once all worker results have been validated. |
| [`createWorld`](createWorld.md) | function | `createWorld(options)` creates an empty world with the given dimension, gravity and solver settings. |
| [`detachVoxelNeighbors`](detachVoxelNeighbors.md) | function | `detachVoxelNeighbors(world, body)` removes the links that grids on other bodies have to the grids of `body`. `removeBody` calls it before i |
| [`drainEvents`](drainEvents.md) | function | `drainEvents(world)` returns the events that were queued since the last call, oldest first, and empties the queue. |
| [`FieldGetter`](FieldGetter.md) | interface | Reads one body field, into `out` when given (allocation-free) or a new array. |
| [`FieldSetter`](FieldSetter.md) | type | Sets one body field after checking it against its `BODY_FIELDS` row, and wakes the body. |
| [`getAdditionalMass`](getAdditionalMass.md) | function | `getAdditionalMass(world, body)` returns the mass that `setAdditionalMass` added to a body: a number in kg, a record of mass properties, or  |
| [`getAngularVelocity`](getAngularVelocity.md) | function | `getAngularVelocity(world, body, out?)` reads a body's world-frame angular velocity in rad/s: a three-component vector `[wx, wy, wz]` in 3-D |
| [`getAxisLocks`](getAxisLocks.md) | function | `getAxisLocks(world, body)` returns `{ translation, rotation }`: a copy of the axis locks of a body. |
| [`getBodyChains`](getBodyChains.md) | function | `getBodyChains(world, body)` returns a new array with the handles of the chains that are attached to `body`, in creation order. |
| [`getBodyColliders`](getBodyColliders.md) | function | List all live collider handles attached to `body`, in insertion order. |
| [`getBodyContacts`](getBodyContacts.md) | function | `getBodyContacts(world, body)` returns the solid contact pairs of `body` that the last detection pass recorded, as an array of `ActiveContac |
| [`getBodyHeightfields`](getBodyHeightfields.md) | function | List the live heightfields attached to `body`. |
| [`getBodyMassFrame`](getBodyMassFrame.md) | function | `getBodyMassFrame(world, body)` returns `{ position, rotation }`: the centre of mass and the principal axes of a body, relative to its autho |
| [`getBodyOriginPose`](getBodyOriginPose.md) | function | `getBodyOriginPose(world, body)` returns `{ position, rotation }`: the world pose of the authored frame of a body. |
| [`getBodySensorOverlaps`](getBodySensorOverlaps.md) | function | All active sensor overlap pairs involving any collider owned by `body` from the last sensor pass. |
| [`getBodySolverOptions`](getBodySolverOptions.md) | function | `getBodySolverOptions(world, body)` returns a copy of the solver options of a body, with the defaults for the options that were not set. |
| [`getBodyType`](getBodyType.md) | function | `getBodyType(world, handle)` returns the type name of a body: `"static"`, `"dynamic"`, `"kinematic-position"` or `"kinematic-velocity"`. |
| [`getBodyUserData`](getBodyUserData.md) | function | Read the application metadata associated with a live body, or `undefined`. |
| [`getBodyVoxelGrids`](getBodyVoxelGrids.md) | function | `getBodyVoxelGrids(world, body)` returns the handles of the voxel grids that are attached to `body`, as a new array. |
| [`getChain`](getChain.md) | function | `getChain(world, handle)` returns a copy of the topology of a chain, or `undefined` when `handle` names no live chain of `world`. |
| [`getChainMaterial`](getChainMaterial.md) | function | `getChainMaterial(world, handle, index)` returns the material values of segment `index` of a chain. |
| [`getChainSegments`](getChainSegments.md) | function | `getChainSegments(world, handle)` returns a new array with the collider handles of the segments of a chain, in vertex order. |
| [`getCollider`](getCollider.md) | function | `getCollider(world, handle)` returns the stored record of a collider, or `undefined` when `handle` names no live collider of `world`. |
| [`getColliderContacts`](getColliderContacts.md) | function | `getColliderContacts(world, collider)` returns the solid contact pairs of one collider that the last detection pass recorded, as an array of |
| [`getColliderContactSkin`](getColliderContactSkin.md) | function | `getColliderContactSkin(world, handle)` returns the contact skin of a collider, in metres. The default is 0. |
| [`getColliderPlacement`](getColliderPlacement.md) | function | `getColliderPlacement(world, handle)` returns `{ offset, rotation }`: the local pose of a collider in the authored frame of its body. |
| [`getColliderPose`](getColliderPose.md) | function | `getColliderPose(world, handle)` returns `{ shape, position, rotation }`: a copy of the shape of a collider and its pose in world coordinate |
| [`getColliderUserData`](getColliderUserData.md) | function | Read the application metadata associated with a live collider, or `undefined`. |
| [`getDamping`](getDamping.md) | function | Read linear and angular damping coefficients (1/s) for a body. |
| [`getGravity`](getGravity.md) | function | Read world gravity in m/s^2 (`[gx, gy]` in 2D, `[gx, gy, gz]` in 3D). |
| [`getGravityScale`](getGravityScale.md) | function | Read the gravity multiplier for a body. |
| [`getHeightfield`](getHeightfield.md) | function | Return an independent copy of a live heightfield's stored state, or `undefined` if stale. |
| [`getHeightfieldColliders`](getHeightfieldColliders.md) | function | List the live collider handles currently owned by a heightfield. |
| [`getKinematicMotion`](getKinematicMotion.md) | function | `getKinematicMotion(world, body, point?)` returns the velocity that a `kinematic-position` body had in the last step, when that step used a  |
| [`getLinearVelocity`](getLinearVelocity.md) | function | `getLinearVelocity(world, handle, out?)` returns the world velocity of the position of a body in m/s. For a dynamic body, this is the veloci |
| [`getMass`](getMass.md) | function | `getMass(world, handle)` returns the body's mass in kg, read straight from the live mass column: the descriptor, collider-derived or overrid |
| [`getNextBodyOriginPose`](getNextBodyOriginPose.md) | function | `getNextBodyOriginPose(world, body)` returns the pose that the origin of a `kinematic-position` body will have after the next step, as `{ po |
| [`getParentChain`](getParentChain.md) | function | `getParentChain(world, segment)` returns the handle of the chain that owns the collider `segment`, or `undefined` when no chain owns it. |
| [`getParentHeightfield`](getParentHeightfield.md) | function | Find the heightfield that owns `collider`, or `undefined`. |
| [`getParentVoxelGrid`](getParentVoxelGrid.md) | function | `getParentVoxelGrid(world, collider)` returns the handle of the voxel grid that owns `collider`, or `undefined` when no grid owns it. |
| [`getPosition`](getPosition.md) | function | `getPosition(world, handle, out?)` returns the world position of a body in metres: `[x, y, z]` in 3-D or `[x, y]` in 2-D. |
| [`getRotation`](getRotation.md) | function | Orientation: a unit quaternion `[w, x, y, z]`; `[angle]` about +z in a 2-D world. |
| [`getSensorOverlaps`](getSensorOverlaps.md) | function | `getSensorOverlaps(world, sensor)` returns the handles of the colliders that overlapped the sensor collider `sensor` in the last detection p |
| [`getVoxel`](getVoxel.md) | function | `getVoxel(world, id, cell)` returns `true` when the cell `cell` of the voxel grid is filled, and `false` when it is empty. |
| [`getVoxelColliders`](getVoxelColliders.md) | function | `getVoxelColliders(world, id)` returns the handles of the colliders that a voxel grid owns, as a new array. |
| [`getVoxelGrid`](getVoxelGrid.md) | function | `getVoxelGrid(world, id)` returns a copy of the record of the voxel grid `id`, or `undefined` when no live grid has this handle. |
| [`getWorldSolverOptions`](getWorldSolverOptions.md) | function | Return a copy of the world's resolved contact solver and sleep settings. |
| [`hasBody`](hasBody.md) | function | `hasBody(world, handle)` returns `true` when `handle` names a live body of `world`, and `false` if not. |
| [`hasChain`](hasChain.md) | function | `hasChain(world, handle)` returns `true` when `handle` names a live chain of `world`, and `false` if not. |
| [`hasHeightfield`](hasHeightfield.md) | function | Whether `handle` names a live heightfield in `world`. |
| [`isBodyEnabled`](isBodyEnabled.md) | function | `isBodyEnabled(world, body)` returns `false` when the body is paused by `setBodyEnabled` or by `enabled: false` in its descriptor, and `true |
| [`KinematicOriginTarget`](KinematicOriginTarget.md) | interface | *Unverified: no doc comment* |
| [`linkVoxelSurfaces`](linkVoxelSurfaces.md) | function | `linkVoxelSurfaces(world, a, b)` links two voxel grids whose faces touch, also when their cell sizes, offsets or axes are different. Bodies  |
| [`MassPropertiesOptions`](MassPropertiesOptions.md) | interface | Optional manual mass-frame and singular-inertia settings for {@link setMassProperties}. |
| [`MassUpdateOptions`](MassUpdateOptions.md) | interface | Options controlling whether collider edits immediately rebuild body mass properties. |
| [`MAX_BODIES`](MAX_BODIES.md) | const | Most body slots one world can hold. |
| [`ParallelOptions`](ParallelOptions.md) | interface | Scheduling controls for a parallel solve. |
| [`PhysicsJob`](PhysicsJob.md) | type | Work assigned to a parallel physics worker. |
| [`PhysicsResult`](PhysicsResult.md) | type | Result returned by a physics worker. |
| [`principalCompound`](principalCompound.md) | function | `principalCompound(world, descriptors)` computes the centre of mass and, in 3-D, the principal axes of a set of collider descriptors. It ret |
| [`PrincipalCompound`](PrincipalCompound-interface-2.md) | interface | Body pose and shape descriptors in a common centre-of-mass, principal-axis frame. |
| [`querySensorOverlaps`](querySensorOverlaps.md) | function | `querySensorOverlaps(world, sensor, filter?, options?)` tests the sensor collider `sensor` against all other colliders at the current poses, |
| [`realignVoxelStates`](realignVoxelStates.md) | function | `realignVoxelStates(world, a, b)` stores the current offset between two voxel grids that `combineVoxelStates` linked on two bodies. Later ed |
| [`removeBody`](removeBody.md) | function | `removeBody(world, handle)` removes a body with its colliders, chains, voxel grids, heightfields and joints. The handle is then no longer va |
| [`removeChain`](removeChain.md) | function | `removeChain(world, handle)` removes a chain and all its segment colliders from its body. |
| [`removeCollider`](removeCollider.md) | function | `removeCollider(world, handle, options?)` detaches one collider from its body. The handle is then no longer live. |
| [`removeColliders`](removeColliders.md) | function | `removeColliders(world, handles, options?)` detaches every named collider in one atomic pass: it validates all handles, by default re-aggreg |
| [`removeHeightfield`](removeHeightfield.md) | function | Detach all colliders of a live heightfield without disturbing other colliders on the body. |
| [`removeVoxelGrid`](removeVoxelGrid.md) | function | `removeVoxelGrid(world, id)` removes a voxel grid and all its colliders from the world. The body stays. |
| [`restore`](restore.md) | function | Puts `world` back into the state recorded by `snapshot`. Throws a `RangeError` for a snapshot of another format, body layout, dimension or i |
| [`RigidStepReport`](RigidStepReport.md) | interface | Body motion and event data from one rigid step. |
| [`runPhysicsJob`](runPhysicsJob.md) | function | `runPhysicsJob(job)` does one unit of work for a parallel stepper and returns `{ id, values }`. A job with a `pairs` field generates contact |
| [`separateVoxelStates`](separateVoxelStates.md) | function | `separateVoxelStates(world, a, b)` removes the link between two voxel grids. The faces at the seam are open again, and later edits of one gr |
| [`setActiveCollisionTypes`](setActiveCollisionTypes.md) | function | `setActiveCollisionTypes(world, handle, mask)` sets the pairs of body types that this collider can touch. `mask` is a bitwise OR of `ActiveC |
| [`setActiveEvents`](setActiveEvents.md) | function | `setActiveEvents(world, handle, mask)` sets the event subscriptions of a collider. `mask` is a bitwise OR of `ActiveEvents` values, or `unde |
| [`setActiveHooks`](setActiveHooks.md) | function | `setActiveHooks(world, handle, mask)` subscribes a collider to the pair filter functions that `step` receives. `mask` is a bitwise OR of `Ac |
| [`setAdditionalMass`](setAdditionalMass.md) | function | `setAdditionalMass(world, body, value)` adds mass to the mass that a dynamic body gets from its colliders. `value` is a mass in kg, or a rec |
| [`setAngularVelocity`](setAngularVelocity.md) | function | `setAngularVelocity(world, handle, value)` sets the world angular velocity of a body, in rad/s, and wakes the body. |
| [`setAxisLocks`](setAxisLocks.md) | function | `setAxisLocks(world, body, locks, options?)` stops the motion of a body along or about selected world axes. The call replaces all earlier lo |
| [`SetAxisLocksOptions`](SetAxisLocksOptions.md) | interface | Options for {@link setAxisLocks}. |
| [`setBodyEnabled`](setBodyEnabled.md) | function | `setBodyEnabled(world, body, enabled)` pauses or resumes one body. A paused body keeps its colliders, joints, velocities and handle. |
| [`setBodyOriginPose`](setBodyOriginPose.md) | function | Move the original body frame as a unit, keeping both world velocities. |
| [`setBodySolverOptions`](setBodySolverOptions.md) | function | `setBodySolverOptions(world, body, options)` changes solver options of a dynamic body. An option that you omit keeps its value. |
| [`setBodyType`](setBodyType.md) | function | `setBodyType(world, body, type, options?)` changes a body to `"static"`, `"dynamic"`, `"kinematic-position"` or `"kinematic-velocity"`. The  |
| [`SetBodyTypeOptions`](SetBodyTypeOptions.md) | interface | Options for {@link setBodyType}. |
| [`setBodyUserData`](setBodyUserData.md) | function | Set or clear (`undefined`) the application metadata associated with a live body. |
| [`setChainMaterial`](setChainMaterial.md) | function | `setChainMaterial(world, handle, material, index?)` changes material values of one segment of a chain, or of all segments when `index` is om |
| [`setChainVertices`](setChainVertices.md) | function | Replace any number of vertices. Handles and collider settings follow segment indices. Extra segments inherit the final segment's settings. |
| [`setColliderContactSkin`](setColliderContactSkin.md) | function | `setColliderContactSkin(world, handle, distance)` sets the contact skin of a collider, in metres. Physical contacts then start at a gap inst |
| [`setColliderEnabled`](setColliderEnabled.md) | function | `setColliderEnabled(world, handle, enabled)` includes or excludes one collider from contacts, overlap events and scene queries. The collider |
| [`setColliderEventThresholds`](setColliderEventThresholds.md) | function | `setColliderEventThresholds(world, handle, settings)` replaces the `hitSpeedThreshold` (m/s) and the `contactForceThreshold` (N) of a collid |
| [`setColliderMass`](setColliderMass.md) | function | Override a solid collider's mass. A number derives inertia from its geometry. An object supplies the local centroid and principal moments as |
| [`setColliderMaterial`](setColliderMaterial.md) | function | Change a single collider's material without recreating its handle. |
| [`setColliderPoses`](setColliderPoses.md) | function | `setColliderPoses(world, edits)` moves one or more colliders relative to their bodies in one operation. Each edit gives a new pose in world  |
| [`setColliderShape`](setColliderShape.md) | function | Replace just the shape of a live collider, preserving its local pose. |
| [`setColliderShapes`](setColliderShapes.md) | function | Change multiple shapes atomically, validating the final balance of each affected body. Pair event history survives until the next step. |
| [`setColliderUserData`](setColliderUserData.md) | function | Set or clear (`undefined`) the application metadata associated with a live collider. |
| [`setCollisionGroups`](setCollisionGroups.md) | function | `setCollisionGroups(world, handle, value)` sets the `{ membership, filter, groupIndex? }` filter that decides which colliders this collider  |
| [`setDamping`](setDamping.md) | function | `setDamping(world, body, linear, angular)` sets the linear and the angular damping of a body, in 1/s. In each step of `dt`, damping divides  |
| [`setDensity`](setDensity.md) | function | `setDensity(world, handle, density, options?)` sets the density of a collider, in kg/m^3 (kg/m^2 in 2-D), and by default updates the mass an |
| [`setGravity`](setGravity.md) | function | `setGravity(world, gravity, wake?)` sets the gravity of a world, in m/s^2. The next `step` uses the new value. |
| [`setGravityScale`](setGravityScale.md) | function | `setGravityScale(world, body, scale)` sets the factor by which the gravity of the world acts on one body. The default is 1. |
| [`setHeightfieldHeights`](setHeightfieldHeights.md) | function | Update the height samples of a live heightfield, preserving surviving per-cell collider handles. |
| [`setHeightfieldHoles`](setHeightfieldHoles.md) | function | Replace or clear the cell-level hole mask on a live heightfield. |
| [`setHeightfieldMaterial`](setHeightfieldMaterial.md) | function | Update surface material coefficients for one heightfield cell (`col` in 2D, `[row, col]` in 3D) or for the entire heightfield when `cell` is |
| [`setKinematicOriginTarget`](setKinematicOriginTarget.md) | function | `setKinematicOriginTarget(world, body, edit)` sets the pose that the origin of a `kinematic-position` body reaches at the end of the next st |
| [`setKinematicTarget`](setKinematicTarget.md) | function | `setKinematicTarget(world, body, position, rotation?)` sets the pose that a `kinematic-position` body reaches at the end of the next step. T |
| [`setLinearVelocity`](setLinearVelocity.md) | function | `setLinearVelocity(world, handle, value)` sets the world velocity of the position of a body, in m/s, and wakes the body. For a dynamic body, |
| [`setMassProperties`](setMassProperties.md) | function | `setMassProperties(world, body, mass, inertia, options?)` sets the mass, in kg, and the inertia, in kg m^2, of a dynamic body. |
| [`setMaterialRules`](setMaterialRules.md) | function | `setMaterialRules(world, handle, rules)` sets how a collider combines its material values with the values of the other collider in a contact |
| [`setPosition`](setPosition.md) | function | `setPosition(world, handle, value)` puts a body at a world position in metres and wakes it. The move is a jump: the velocity does not change |
| [`setRotation`](setRotation.md) | function | `setRotation(world, handle, value)` sets the orientation of a body and wakes it. The value is a quaternion `[w, x, y, z]` in 3-D and `[angle |
| [`setSensor`](setSensor.md) | function | Switch between contact and sensor events at the next step. |
| [`setSolverGroups`](setSolverGroups.md) | function | `setSolverGroups(world, handle, value)` sets the `{ membership, filter, groupIndex? }` filter that decides which contacts of this collider g |
| [`setSurfaceVelocity`](setSurfaceVelocity.md) | function | `setSurfaceVelocity(world, handle, velocity)` gives the surface of a collider a velocity in m/s, as on a conveyor belt. Friction then drives |
| [`setVoxel`](setVoxel.md) | function | `setVoxel(world, id, cell, filled)` fills or empties one cell of a voxel grid and updates the colliders of the grid. It is the same as `setV |
| [`setVoxelGridSettings`](setVoxelGridSettings.md) | function | `setVoxelGridSettings(world, id, patch)` changes the material and the interaction settings of all current and future cells of a voxel grid. |
| [`setVoxels`](setVoxels.md) | function | `setVoxels(world, id, edits)` fills or empties several cells of a voxel grid in one operation and updates the colliders of the grid. |
| [`setWorldSolverOptions`](setWorldSolverOptions.md) | function | Update world-level solver, threshold and sleep settings atomically at runtime. Disabling sleep wakes all sleeping bodies immediately; disabl |
| [`sleepBody`](sleepBody.md) | function | `sleepBody(world, body)` puts a dynamic body to sleep. The step then skips the body until it wakes. |
| [`snapshot`](snapshot.md) | function | `snapshot(world)` returns the complete state of `world` and its storable `userData` as a new `ArrayBuffer`. `restore` puts a world back into |
| [`SNAPSHOT_FORMAT`](SNAPSHOT_FORMAT.md) | const | Snapshot format version; bump it when the encoding or the world shape changes. |
| [`SolverReport`](SolverReport.md) | interface | Measurements from the constraint solver. |
| [`SolverWorker`](SolverWorker.md) | type | A dedicated Worker or MessagePort using either web or Node messaging. |
| [`spliceChainVertices`](spliceChainVertices.md) | function | `spliceChainVertices(world, handle, start, deleteCount, inserted?)` removes `deleteCount` vertices of a chain from index `start` and inserts |
| [`step`](step.md) | function | `step(world, dt, hooks?)` advances `world` by one time step of `dt` seconds. It changes the world in place and returns nothing. |
| [`stepContinuous`](stepContinuous.md) | function | Adaptive translational and rotational CCD with deterministic substeps. Each accepted substep counts in world.steps. |
| [`stepWithReports`](stepWithReports.md) | function | Run a rigid step and copy the frame's notifications. Pass a WASM or worker stepper as the third argument to collect the same information on  |
| [`VoxelData`](VoxelData.md) | type | Rows and packed integers are grid indices. Packed floats are sample points relative to the grid origin, converted by flooring each coordinat |
| [`VoxelEdit`](VoxelEdit.md) | interface | Change to one cell of a voxel grid. |
| [`VoxelOptions`](VoxelOptions.md) | interface | `interface VoxelOptions` holds the optional settings for the colliders that `voxels` and `addVoxelGrid` make: the grid origin, the material  |
| [`voxels`](voxels.md) | function | `voxels(data, voxelSize, options?)` packs filled cells into boxes and returns one collider descriptor for each box. It does not use a world. |
| [`wakeTouching`](wakeTouching.md) | function | Wakes sleeping dynamic bodies touching `body` through non-sensor contacts (and, unless `propagate: false`, any sleeping dynamic bodies trans |
| [`WakeTouchingOptions`](WakeTouchingOptions.md) | interface | Options for {@link wakeTouching}. |

<!-- END GENERATED -->
