[PhysJS Reference](../../index.md) / Box2D Compatibility

# Box2D Compatibility

<!-- BEGIN GENERATED (api-docs-gen) -->

69 public exports in category **Box2D Compatibility**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyWind`](applyWind.md) | function | Add projected pressure loads for the next step and return their world application points. |
| [`box3DContactHooks`](box3DContactHooks.md) | function | Create step hooks for Box3D-style hull and terrain contact patches. Rebuild after adding or removing mesh members. Vertex edits preserve mem |
| [`Box3DContactOptions`](Box3DContactOptions.md) | interface | Live Box3D rigid contact controls. A mesh is one group of triangle handles. |
| [`Box3DMixCallback`](Box3DMixCallback.md) | type | Custom friction or restitution mixer for live `box3DContactHooks` pairs and mesh patches. |
| [`BoxBodyCastOptions`](BoxBodyCastOptions.md) | interface | *Unverified: no doc comment* |
| [`BoxBodyEvent`](BoxBodyEvent.md) | interface | *Unverified: no doc comment* |
| [`BoxBodyFrame`](BoxBodyFrame.md) | interface | Pose of the PhysJS mass frame in native body coordinates. XYZ and WXYZ, even in 2D. |
| [`BoxBodyHit`](BoxBodyHit.md) | interface | Body casts return world points. The normal is zero on initial overlap. |
| [`BoxBodyMoverOptions`](BoxBodyMoverOptions.md) | interface | *Unverified: no doc comment* |
| [`BoxBodyOptions`](BoxBodyOptions.md) | interface | Masks and initial probe orientation, independent of the body's placement. |
| [`BoxBodyPlane`](BoxBodyPlane.md) | interface | A mover plane and the obstacle's core point relative to the mover origin. |
| [`BoxBodyQueries`](BoxBodyQueries.md) | type | *Unverified: no doc comment* |
| [`BoxBodyTransform`](BoxBodyTransform.md) | interface | An absolute pose of the original Box3D body origin. The default orientation is identity. |
| [`BoxCastOptions`](BoxCastOptions.md) | type | *Unverified: no doc comment* |
| [`BoxContactEvent`](BoxContactEvent.md) | type | Ordered replay transition. Handles and shape IDs refer to the original endpoints, which can have been destroyed by the time an end is delive |
| [`boxContactFilter`](boxContactFilter.md) | function | Pass as step's filter hook when advancing an imported world directly. |
| [`BoxContactImpulse`](BoxContactImpulse.md) | interface | One solved contact point in an ordered recording frame. All impulses are in N s. |
| [`BoxContactState`](BoxContactState.md) | interface | Contact lifetimes retained separately from the PhysJS touch and impulse caches. Meshes are keyed by the first collider in each native child. |
| [`BoxContinuousImpact`](BoxContinuousImpact.md) | interface | Continuous impact with additional Box recovery data. |
| [`BoxCustomFilter`](BoxCustomFilter.md) | type | A pure decision on an otherwise eligible contact, sensor or CCD pair. |
| [`BoxFilterShape`](BoxFilterShape.md) | interface | Shape identity and filter data supplied to a custom contact filter. |
| [`BoxGeometryEdit`](BoxGeometryEdit.md) | type | A host-only b3Shape_SetHull or b3Shape_SetMesh call. Data contains byteCount bytes starting at the native geometry header, without pointers. |
| [`BoxHitEvent`](BoxHitEvent.md) | interface | A subscribed impact in Box endpoint order. A contact slot can be reused. |
| [`BoxHitIdentity`](BoxHitIdentity.md) | interface | Identifiers of the PhysJS collider and its corresponding native shape part. |
| [`BoxIslandState`](BoxIslandState.md) | interface | Native body ordering in each awake island and sleeping solver set. |
| [`BoxJointSettings`](BoxJointSettings.md) | interface | Common controls stored separately from type-specific motors, limits and springs. |
| [`BoxJointState`](BoxJointState.md) | interface | Joint state in a box image. |
| [`BoxMaterialEdit`](BoxMaterialEdit.md) | interface | An indexed material assignment observed by the host but missing from a Box3D command stream. |
| [`BoxMixCallback`](BoxMixCallback.md) | type | A pure friction or restitution mixer. Use a symmetric function since collider order and the number of calls can differ between solvers. |
| [`BoxOverlapHit`](BoxOverlapHit.md) | interface | For grouped overlaps the first matching collider represents the whole shape. |
| [`BoxProxy`](BoxProxy.md) | interface | *Unverified: no doc comment* |
| [`BoxProxyState`](BoxProxyState.md) | interface | *Unverified: no doc comment* |
| [`BoxQuery`](BoxQuery.md) | interface | Recorded spatial query and its position in the replay sequence. |
| [`BoxQueryBindings`](BoxQueryBindings.md) | interface | The query bindings from the same decoded snapshot, replay result or retained frame. |
| [`boxQueryFilter`](boxQueryFilter.md) | function | Queries use the two mask intersections without group overrides or host callbacks. |
| [`BoxQueryFilter`](BoxQueryFilter-interface-2.md) | interface | Category and mask bits for a Box query. |
| [`BoxQueryIndex`](BoxQueryIndex.md) | type | *Unverified: no doc comment* |
| [`BoxQueryShape`](BoxQueryShape.md) | type | *Unverified: no doc comment* |
| [`BoxQueryTag`](BoxQueryTag.md) | interface | Identifiers for a shape in a recorded Box query. |
| [`BoxRayHit`](BoxRayHit.md) | type | Fraction of maxDistance when the ray has a finite extent. |
| [`BoxRayOptions`](BoxRayOptions.md) | type | *Unverified: no doc comment* |
| [`BoxReplayOptions`](BoxReplayOptions.md) | interface | Settings for replaying a box recording. |
| [`BoxSceneOptions`](BoxSceneOptions.md) | interface | Filter by full-width native masks and, optionally, ordinary PhysJS exclusions. |
| [`boxSceneQueries`](boxSceneQueries.md) | function | Query live Box bindings. For example, boxSceneQueries(replay.world, replay). |
| [`BoxSceneQueries`](BoxSceneQueries-type-2.md) | type | Public live and captured query interfaces. |
| [`BoxSensorEvent`](BoxSensorEvent.md) | interface | *Unverified: no doc comment* |
| [`BoxSensorState`](BoxSensorState.md) | interface | Retained directional overlaps and candidate ordering for sensorTiming 'box'. |
| [`BoxShapeFilter`](BoxShapeFilter.md) | interface | Collision bits, group override and custom filter flag for a shape. |
| [`BoxShapeHit`](BoxShapeHit.md) | type | *Unverified: no doc comment* |
| [`BoxShapeProxy`](BoxShapeProxy.md) | interface | Up to 64 relative points, in metres, swept with an optional spherical radius. |
| [`BoxShapeSlots`](BoxShapeSlots.md) | interface | *Unverified: no doc comment* |
| [`BoxSleepEvent`](BoxSleepEvent.md) | interface | *Unverified: no doc comment* |
| [`BoxSubscriptions`](BoxSubscriptions.md) | interface | Event types requested for one Box collider. |
| [`BoxSurface`](BoxSurface.md) | interface | Native material identifier and tangential motion of a Box surface. |
| [`BoxSweepState`](BoxSweepState.md) | interface | Native sweep traversal for deferred continuous collision detection. |
| [`BoxWorldSettings`](BoxWorldSettings.md) | interface | Speed limits and solver controls for a Box world. |
| [`createBoxQueryIndex`](createBoxQueryIndex.md) | function | Capture the world and its native identity maps together. Pass new bindings to refresh after seeking a replay to another retained frame. |
| [`decodeBoxSnapshot`](decodeBoxSnapshot.md) | function | Import the initial image of a trusted B2RC 3.13 or B3RC 2.2 recording. Time and step count start at zero. config.stepIndex records the nativ |
| [`firstBoxHits`](firstBoxHits.md) | function | Preserve hit order, retaining each independent unbound collider and one hit per Box shape. |
| [`getBoxBodyPose`](getBoxBodyPose.md) | function | Recover the native Box body origin and rotation for a live or restored world. Supply bodyFrames for the final world, or bodyFrameHistory.get |
| [`inspectBoxRecording`](inspectBoxRecording.md) | function | Inspect framing without executing commands or interpreting native world memory. |
| [`MaterialMixCallback`](MaterialMixCallback.md) | type | Live host friction or restitution mixer receiving numeric collider `userMaterialId`s (default 0). |
| [`materialMixHooks`](materialMixHooks.md) | function | Create step hooks for custom live friction/restitution mixing callbacks and 2D normal-following tangent speeds, usable directly with `step() |
| [`MaterialMixOptions`](MaterialMixOptions.md) | interface | Live host contact mixing callbacks and Box2D-style 2D normal-following tangent speeds. |
| [`replayBoxCommands`](replayBoxCommands.md) | function | Replay supported native commands on a private copy of the matching initial PhysJS world. Only use trusted recordings. Native solver snapshot |
| [`replayBoxRecording`](replayBoxRecording.md) | function | Decode and replay a complete, trusted recording without a caller-supplied world. |
| [`WindLoad`](WindLoad.md) | interface | Aerodynamic load and its point of application. |
| [`WindOptions`](WindOptions.md) | interface | Controls for the wind load on a moving surface. |
| [`withMaterialMix`](withMaterialMix.md) | function | Attach custom live material mixing callbacks and/or 2D normal-following tangent speeds to existing step hooks (such as `box2DContactHooks` o |

<!-- END GENERATED -->
