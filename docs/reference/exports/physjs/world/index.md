[PhysJS Reference](../../index.md) / World

# World

<!-- BEGIN GENERATED (api-docs-gen) -->

157 public exports in category **World**.

| Export | Kind | Description |
| --- | --- | --- |
| [`ActiveContact`](ActiveContact.md) | interface | Contact pair and solver data from the last detection pass. |
| [`addBody`](addBody.md) | function | Adds a body and returns its handle. |
| [`addChain`](addChain.md) | function | Attach a massless chain. Vertices are body-local and the right side is solid. |
| [`addCollider`](addCollider.md) | function | Attach one shape. A mass-bearing collider replaces explicit mass and inertia on a dynamic body. |
| [`addColliders`](addColliders.md) | function | Attach a set of shapes atomically. Its combined mass must keep the body's centre and principal axes unless `updateMass` is false. |
| [`addHeightfield`](addHeightfield.md) | function | Attach a live editable 2D or 3D heightfield to `body`. In 2D worlds pass a 1D height array (`NumericInput`); in 3D worlds pass row-major `Nu |
| [`addVoxelGrid`](addVoxelGrid.md) | function | Attach a sparse grid. Duplicate input cells count once. Ordinary compound mass constraints apply, including after changes to the occupied ce |
| [`applyMassFromShapes`](applyMassFromShapes.md) | function | Recompute a body's mass properties (and automatic mass frame, if enabled) from its attached colliders. |
| [`AttachedChainOptions`](AttachedChainOptions.md) | interface | Options for a chain attached to a body. |
| [`AxisLocks`](AxisLocks.md) | interface | Restrictions on body motion by axis. |
| [`bodyCount`](bodyCount.md) | function | Number of live bodies. |
| [`BodyMoveEvent`](BodyMoveEvent.md) | interface | Final pose and sleep transition of a body in a rigid step. |
| [`BodySensorOverlap`](BodySensorOverlap.md) | interface | Active sensor overlap pair involving a queried body. |
| [`ChainMaterial`](ChainMaterial.md) | type | Material properties shared by chain segments. |
| [`ChainTopology`](ChainTopology.md) | interface | Connectivity of the segments in a chain. |
| [`checksum`](checksum.md) | function | 32-bit FNV-1a of the world's physical state, as 8 hex digits. Equal physical worlds give equal checksums regardless of host `userData`. |
| [`colliderHandles`](colliderHandles.md) | function | List all live collider handles in the world, in insertion order. |
| [`ColliderPoseEdit`](ColliderPoseEdit.md) | interface | *Unverified: no doc comment* |
| [`ColliderShapeEdit`](ColliderShapeEdit.md) | type | Replace geometry while retaining the handle, owner, material and interaction settings. Omit offset or rotation to keep that component of the |
| [`combineVoxelStates`](combineVoxelStates.md) | function | Join aligned disjoint chunks. Optional shift is the origin of B relative to A in integer cells. Physical edits propagate automatically in bo |
| [`ContinuousImpact`](ContinuousImpact.md) | interface | Contact manifold with the time of first contact in the interval. |
| [`ContinuousOptions`](ContinuousOptions.md) | interface | Controls for continuous collision detection. |
| [`createParallelStepper`](createParallelStepper.md) | function | Advance a private trial. Publish only once all worker results have been validated. |
| [`createWorld`](createWorld.md) | function | Creates an empty PhysJS simulation world, resolving dimensions, gravity, integrator, and solver settings against package defaults and MathTS |
| [`detachVoxelNeighbors`](detachVoxelNeighbors.md) | function | Repair external neighbors before the owner's collider and slot handles disappear. |
| [`drainEvents`](drainEvents.md) | function | Returns the events queued since the last call, oldest first, and clears the queue. |
| [`FieldGetter`](FieldGetter.md) | interface | Reads one body field, into `out` when given (allocation-free) or a new array. |
| [`FieldSetter`](FieldSetter.md) | type | Sets one body field after checking it against its `BODY_FIELDS` row, and wakes the body. |
| [`getAdditionalMass`](getAdditionalMass.md) | function | A detached copy, or zero when no mass was added. |
| [`getAngularVelocity`](getAngularVelocity.md) | function | World angular velocity, rad/s; `[omega]` about +z in a 2-D world. |
| [`getAxisLocks`](getAxisLocks.md) | function | Read a copy. Fully locked and fully free rotation use the boolean form. |
| [`getBodyChains`](getBodyChains.md) | function | List the chains attached to a body. |
| [`getBodyColliders`](getBodyColliders.md) | function | List all live collider handles attached to `body`, in insertion order. |
| [`getBodyContacts`](getBodyContacts.md) | function | Non-sensor pairs accepted at the last detection pass. Removed and disabled shapes are omitted. |
| [`getBodyHeightfields`](getBodyHeightfields.md) | function | List the live heightfields attached to `body`. |
| [`getBodyMassFrame`](getBodyMassFrame.md) | function | Pose of the solver's principal axes and mass centre in the original body frame. |
| [`getBodyOriginPose`](getBodyOriginPose.md) | function | World pose of the original body frame. getPosition and getRotation use the solver frame. |
| [`getBodySensorOverlaps`](getBodySensorOverlaps.md) | function | All active sensor overlap pairs involving any collider owned by `body` from the last sensor pass. |
| [`getBodySolverOptions`](getBodySolverOptions.md) | function | Return a copy. Bodies without overrides use group zero and the world's sweep count. |
| [`getBodyType`](getBodyType.md) | function | The body's type. |
| [`getBodyUserData`](getBodyUserData.md) | function | Read the application metadata associated with a live body, or `undefined`. |
| [`getBodyVoxelGrids`](getBodyVoxelGrids.md) | function | List the voxel grids attached to a body. |
| [`getChain`](getChain.md) | function | Returns an independent copy of the topology, or undefined for a stale handle. |
| [`getChainMaterial`](getChainMaterial.md) | function | Return the current numeric coefficients for one segment. |
| [`getChainSegments`](getChainSegments.md) | function | List the collider handles of a live chain. |
| [`getCollider`](getCollider.md) | function | The stored collider record, or `undefined` for a handle that is not live. |
| [`getColliderContacts`](getColliderContacts.md) | function | List active contacts for the specified live collider. |
| [`getColliderContactSkin`](getColliderContactSkin.md) | function | Read the physical stand-off in metres. A sensor retains its setting for later use. |
| [`getColliderPlacement`](getColliderPlacement.md) | function | Collider placement in the original body frame, suitable for a subsequent edit. |
| [`getColliderPose`](getColliderPose.md) | function | A detached world-space shape and transform for direct geometry queries. |
| [`getColliderUserData`](getColliderUserData.md) | function | Read the application metadata associated with a live collider, or `undefined`. |
| [`getDamping`](getDamping.md) | function | Read linear and angular damping coefficients (1/s) for a body. |
| [`getGravity`](getGravity.md) | function | Read world gravity in m/s^2 (`[gx, gy]` in 2D, `[gx, gy, gz]` in 3D). |
| [`getGravityScale`](getGravityScale.md) | function | Read the gravity multiplier for a body. |
| [`getHeightfield`](getHeightfield.md) | function | Return an independent copy of a live heightfield's stored state, or `undefined` if stale. |
| [`getHeightfieldColliders`](getHeightfieldColliders.md) | function | List the live collider handles currently owned by a heightfield. |
| [`getKinematicMotion`](getKinematicMotion.md) | function | Read the last accepted origin command's velocity. Ordinary solver velocities are reset at the endpoint so an uncommanded platform stays stil |
| [`getLinearVelocity`](getLinearVelocity.md) | function | World linear velocity, m/s; `[vx, vy]` in a 2-D world. |
| [`getMass`](getMass.md) | function | The body's mass, kg; `Infinity` on a body that is not dynamic. |
| [`getNextBodyOriginPose`](getNextBodyOriginPose.md) | function | Pending pose of the authored frame, or its current pose before a command. |
| [`getParentChain`](getParentChain.md) | function | Find the chain that owns a segment collider. |
| [`getParentHeightfield`](getParentHeightfield.md) | function | Find the heightfield that owns `collider`, or `undefined`. |
| [`getParentVoxelGrid`](getParentVoxelGrid.md) | function | Find the voxel grid that owns a collider. |
| [`getPosition`](getPosition.md) | function | World position of the body, metres; `[x, y]` in a 2-D world. |
| [`getRotation`](getRotation.md) | function | Orientation: a unit quaternion `[w, x, y, z]`; `[angle]` about +z in a 2-D world. |
| [`getSensorOverlaps`](getSensorOverlaps.md) | function | Live visitors observed in the last sensor pass. This does not re-run the application filter. |
| [`getVoxel`](getVoxel.md) | function | Binary search on canonical integer coordinates. |
| [`getVoxelColliders`](getVoxelColliders.md) | function | List the colliders of a live voxel grid. |
| [`getVoxelGrid`](getVoxelGrid.md) | function | An independent copy of the sparse occupancy, packed handles and coupling links. |
| [`getWorldSolverOptions`](getWorldSolverOptions.md) | function | Return a copy of the world's resolved contact solver and sleep settings. |
| [`hasBody`](hasBody.md) | function | Whether `handle` names a live body of `world`. |
| [`hasChain`](hasChain.md) | function | Check whether a chain handle is live. |
| [`hasHeightfield`](hasHeightfield.md) | function | Whether `handle` names a live heightfield in `world`. |
| [`isBodyEnabled`](isBodyEnabled.md) | function | A sleeping body participates in collision detection. A disabled body does not. |
| [`KinematicOriginTarget`](KinematicOriginTarget.md) | interface | *Unverified: no doc comment* |
| [`linkVoxelSurfaces`](linkVoxelSurfaces.md) | function | Link disjoint chunks by the positive-area portion of their touching faces. Cell sizes, tangential offsets and local axes may differ. |
| [`MassPropertiesOptions`](MassPropertiesOptions.md) | interface | Optional manual mass-frame and singular-inertia settings for {@link setMassProperties}. |
| [`MassUpdateOptions`](MassUpdateOptions.md) | interface | Options controlling whether collider edits immediately rebuild body mass properties. |
| [`MAX_BODIES`](MAX_BODIES.md) | const | Most body slots one world can hold. |
| [`ParallelOptions`](ParallelOptions.md) | interface | Scheduling controls for a parallel solve. |
| [`PhysicsJob`](PhysicsJob.md) | type | Work assigned to a parallel physics worker. |
| [`PhysicsResult`](PhysicsResult.md) | type | Result returned by a physics worker. |
| [`principalCompound`](principalCompound.md) | function | Fit a centre-of-mass frame to authored local transforms. Pass position and rotation to addBody, then attach colliders with addColliders. Wor |
| [`PrincipalCompound`](PrincipalCompound-interface-2.md) | interface | Body pose and shape descriptors in a common centre-of-mass, principal-axis frame. |
| [`querySensorOverlaps`](querySensorOverlaps.md) | function | Re-test a sensor at the current poses, after integration or a teleport. Supply the same filter as the step to reproduce application exclusio |
| [`realignVoxelStates`](realignVoxelStates.md) | function | Adopt the current relative shift for future occupancy edits and cached patches. An invalid alignment or overlap leaves both grids untouched. |
| [`removeBody`](removeBody.md) | function | Removes a body. Its handle, and every copy of it, becomes invalid. |
| [`removeChain`](removeChain.md) | function | Detach all segments without disturbing other chains or colliders. |
| [`removeCollider`](removeCollider.md) | function | Detach one collider. |
| [`removeColliders`](removeColliders.md) | function | Remove compound parts atomically, rejecting an unbalanced remainder unless `updateMass` is false. |
| [`removeHeightfield`](removeHeightfield.md) | function | Detach all colliders of a live heightfield without disturbing other colliders on the body. |
| [`removeVoxelGrid`](removeVoxelGrid.md) | function | Remove the grid and its associated collision geometry. |
| [`restore`](restore.md) | function | Puts `world` back into the state recorded by `snapshot`. Throws a `RangeError` for a snapshot of another format, body layout, dimension or i |
| [`RigidStepReport`](RigidStepReport.md) | interface | Body motion and event data from one rigid step. |
| [`runPhysicsJob`](runPhysicsJob.md) | function | Worker entry point for both contact generation and constraint sweeps. |
| [`separateVoxelStates`](separateVoxelStates.md) | function | Expose faces at the shared boundary and stop synchronizing future changes. |
| [`setActiveCollisionTypes`](setActiveCollisionTypes.md) | function | Change the attached body pairs accepted by this collider. Pass undefined to clear its explicit mask. Existing touching pairs transition on t |
| [`setActiveEvents`](setActiveEvents.md) | function | Replace the collision and force event subscriptions without waking a body or changing the current contacts. Pass undefined to restore defaul |
| [`setActiveHooks`](setActiveHooks.md) | function | Change the pair filter subscriptions. A different decision can wake a resting contact. |
| [`setAdditionalMass`](setAdditionalMass.md) | function | Add to collider-derived mass. Zero clears the addition. A number preserves the radius of gyration. Full properties are in the authored body  |
| [`setAngularVelocity`](setAngularVelocity.md) | function | Sets the world angular velocity, rad/s. Must be zero on a body type that does not integrate. |
| [`setAxisLocks`](setAxisLocks.md) | function | Replace the body's world-axis locks, clearing omitted axes. |
| [`SetAxisLocksOptions`](SetAxisLocksOptions.md) | interface | Options for {@link setAxisLocks}. |
| [`setBodyEnabled`](setBodyEnabled.md) | function | Pause or resume one rigid body without destroying its colliders, constraints or motion. |
| [`setBodyOriginPose`](setBodyOriginPose.md) | function | Move the original body frame as a unit, keeping both world velocities. |
| [`setBodySolverOptions`](setBodySolverOptions.md) | function | Update the supplied options on a dynamic body. Omitted options keep their current values. |
| [`setBodyType`](setBodyType.md) | function | Change the motion model. Returning to dynamic derives fresh mass from the current shapes. |
| [`SetBodyTypeOptions`](SetBodyTypeOptions.md) | interface | Options for {@link setBodyType}. |
| [`setBodyUserData`](setBodyUserData.md) | function | Set or clear (`undefined`) the application metadata associated with a live body. |
| [`setChainMaterial`](setChainMaterial.md) | function | Patch one segment, or the entire chain when the index is omitted. |
| [`setChainVertices`](setChainVertices.md) | function | Replace any number of vertices. Handles and collider settings follow segment indices. Extra segments inherit the final segment's settings. |
| [`setColliderContactSkin`](setColliderContactSkin.md) | function | Set the physical stand-off in metres without changing geometry or mass. Wake existing and newly supported bodies and retire only this collid |
| [`setColliderEnabled`](setColliderEnabled.md) | function | Temporarily exclude a collider from contacts and queries, retaining its mass. |
| [`setColliderEventThresholds`](setColliderEventThresholds.md) | function | Replace both thresholds without waking a body. ActiveEvents flags are unchanged. |
| [`setColliderMass`](setColliderMass.md) | function | Override a solid collider's mass. A number derives inertia from its geometry. An object supplies the local centroid and principal moments as |
| [`setColliderMaterial`](setColliderMaterial.md) | function | Change a single collider's material without recreating its handle. |
| [`setColliderPoses`](setColliderPoses.md) | function | Change collider poses together while retaining the current geometry. Each transform refers to the world before any mass frame changes. |
| [`setColliderShape`](setColliderShape.md) | function | Replace just the shape of a live collider, preserving its local pose. |
| [`setColliderShapes`](setColliderShapes.md) | function | Change multiple shapes atomically, validating the final balance of each affected body. Pair event history survives until the next step. |
| [`setColliderUserData`](setColliderUserData.md) | function | Set or clear (`undefined`) the application metadata associated with a live collider. |
| [`setCollisionGroups`](setCollisionGroups.md) | function | Update detection masks. |
| [`setDamping`](setDamping.md) | function | Set linear and angular damping for a body. |
| [`setDensity`](setDensity.md) | function | Recompute mass properties and reject edits that unbalance a compound unless `updateMass` is false. |
| [`setGravity`](setGravity.md) | function | Update world gravity and optionally wake bodies. |
| [`setGravityScale`](setGravityScale.md) | function | Set the gravity multiplier for a body. |
| [`setHeightfieldHeights`](setHeightfieldHeights.md) | function | Update the height samples of a live heightfield, preserving surviving per-cell collider handles. |
| [`setHeightfieldHoles`](setHeightfieldHoles.md) | function | Replace or clear the cell-level hole mask on a live heightfield. |
| [`setHeightfieldMaterial`](setHeightfieldMaterial.md) | function | Update surface material coefficients for one heightfield cell (`col` in 2D, `[row, col]` in 3D) or for the entire heightfield when `cell` is |
| [`setKinematicOriginTarget`](setKinematicOriginTarget.md) | function | Change either or both components of a prescribed pose in authored coordinates. |
| [`setKinematicTarget`](setKinematicTarget.md) | function | Move a position-driven kinematic body during the next step, transferring contact momentum. |
| [`setLinearVelocity`](setLinearVelocity.md) | function | Sets the world linear velocity, m/s. Must be zero on a body type that does not integrate. |
| [`setMassProperties`](setMassProperties.md) | function | Override collider-derived mass and inertia until the next mass-bearing collider edit. |
| [`setMaterialRules`](setMaterialRules.md) | function | Replace per-coefficient mixing rules. An empty object restores catalog defaults. |
| [`setPosition`](setPosition.md) | function | Moves the body to a world position, metres. |
| [`setRotation`](setRotation.md) | function | Sets the orientation: a quaternion `[w, x, y, z]` (normalized), or `[angle]` in 2-D. |
| [`setSensor`](setSensor.md) | function | Switch between contact and sensor events at the next step. |
| [`setSolverGroups`](setSolverGroups.md) | function | Update impulse masks without changing contact detection. |
| [`setSurfaceVelocity`](setSurfaceVelocity.md) | function | Drive tangential friction without moving the collider's geometry. |
| [`setVoxel`](setVoxel.md) | function | Update a voxel and its collision representation. |
| [`setVoxelGridSettings`](setVoxelGridSettings.md) | function | Set shared material and filtering options for all current and future cells. |
| [`setVoxels`](setVoxels.md) | function | Apply an atomic batch, with the last edit for each cell taking precedence. Coupled neighbors update automatically before this function retur |
| [`setWorldSolverOptions`](setWorldSolverOptions.md) | function | Update world-level solver, threshold and sleep settings atomically at runtime. Disabling sleep wakes all sleeping bodies immediately; disabl |
| [`sleepBody`](sleepBody.md) | function | Put a body to sleep. |
| [`snapshot`](snapshot.md) | function | The whole world as bytes. |
| [`SNAPSHOT_FORMAT`](SNAPSHOT_FORMAT.md) | const | Snapshot format version; bump it when the encoding or the world shape changes. |
| [`SolverReport`](SolverReport.md) | interface | Measurements from the constraint solver. |
| [`SolverWorker`](SolverWorker.md) | type | A dedicated Worker or MessagePort using either web or Node messaging. |
| [`spliceChainVertices`](spliceChainVertices.md) | function | Splice a contiguous vertex range. A surviving start vertex keeps its outgoing segment handle. Replacements reuse deleted slots and insertion |
| [`step`](step.md) | function | Advances the world by `dt` seconds: |
| [`stepContinuous`](stepContinuous.md) | function | Adaptive translational and rotational CCD with deterministic substeps. Each accepted substep counts in world.steps. |
| [`stepWithReports`](stepWithReports.md) | function | Run a rigid step and copy the frame's notifications. Pass a WASM or worker stepper as the third argument to collect the same information on  |
| [`VoxelData`](VoxelData.md) | type | Rows and packed integers are grid indices. Packed floats are sample points relative to the grid origin, converted by flooring each coordinat |
| [`VoxelEdit`](VoxelEdit.md) | interface | Change to one cell of a voxel grid. |
| [`VoxelOptions`](VoxelOptions.md) | interface | Settings for a grid of voxel colliders. |
| [`voxels`](voxels.md) | function | Produce plain solid descriptors for scenario assets or principalCompound. Use addVoxelGrid for editable occupancy and shared-face filtering. |
| [`wakeTouching`](wakeTouching.md) | function | Wakes sleeping dynamic bodies touching `body` through non-sensor contacts (and, unless `propagate: false`, any sleeping dynamic bodies trans |
| [`WakeTouchingOptions`](WakeTouchingOptions.md) | interface | Options for {@link wakeTouching}. |

<!-- END GENERATED -->
