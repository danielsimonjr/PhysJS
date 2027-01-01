[PhysJS Reference](../../index.md) / Box2D Compatibility

# Box2D Compatibility

<!-- BEGIN GENERATED (api-docs-gen) -->

69 public exports in category **Box2D Compatibility**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyWind`](applyWind.md) | function | `applyWind(world, handle, velocity, options?)` evaluates projected aerodynamic pressure loads in SI units on collider `handle` at its curren |
| [`box3DContactHooks`](box3DContactHooks.md) | function | `box3DContactHooks(world, options?)` builds a `StepHooks` object for 3-D sequential contact solving that merges each registered triangle mes |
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
| [`boxContactFilter`](boxContactFilter.md) | function | `boxContactFilter(world, filters, custom?)` returns a pair predicate `({ colliderA, colliderB }) => boolean` that applies full-width 64-bit  |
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
| [`boxQueryFilter`](boxQueryFilter.md) | function | `boxQueryFilter(filters, query)` builds a PhysJS `QueryFilter` whose `predicate` tests full-width 64-bit Box category and mask intersections |
| [`BoxQueryFilter`](BoxQueryFilter-interface-2.md) | interface | Category and mask bits for a Box query. |
| [`BoxQueryIndex`](BoxQueryIndex.md) | type | *Unverified: no doc comment* |
| [`BoxQueryShape`](BoxQueryShape.md) | type | *Unverified: no doc comment* |
| [`BoxQueryTag`](BoxQueryTag.md) | interface | Identifiers for a shape in a recorded Box query. |
| [`BoxRayHit`](BoxRayHit.md) | type | Fraction of maxDistance when the ray has a finite extent. |
| [`BoxRayOptions`](BoxRayOptions.md) | type | *Unverified: no doc comment* |
| [`BoxReplayOptions`](BoxReplayOptions.md) | interface | Settings for replaying a box recording. |
| [`BoxSceneOptions`](BoxSceneOptions.md) | interface | Filter by full-width native masks and, optionally, ordinary PhysJS exclusions. |
| [`boxSceneQueries`](boxSceneQueries.md) | function | `boxSceneQueries(world, bindings)` returns a frozen live scene-query interface (`raycast`, `raycastAll`, `shapeCast`, `shapeCastAll`, `overl |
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
| [`createBoxQueryIndex`](createBoxQueryIndex.md) | function | `createBoxQueryIndex(world, bindings)` captures a snapshot of `world` and its native Box bindings into a frozen BVH-accelerated query index  |
| [`decodeBoxSnapshot`](decodeBoxSnapshot.md) | function | `decodeBoxSnapshot(source, options?)` imports the initial 64-bit native image and geometry registry of a trusted B2RC 3.13 or B3RC 2.2 recor |
| [`firstBoxHits`](firstBoxHits.md) | function | `firstBoxHits(hits)` returns a new array keeping the first hit for each distinct native `shapeId` and all hits without a `shapeId`, preservi |
| [`getBoxBodyPose`](getBoxBodyPose.md) | function | `getBoxBodyPose(world, body, frames)` converts the stored PhysJS principal mass-frame pose of `body` back to its native Box body origin posi |
| [`inspectBoxRecording`](inspectBoxRecording.md) | function | `inspectBoxRecording(source)` inspects the header, command framing, Box3D geometry registry, and query-tag inventory of a B2RC 3.13 or B3RC  |
| [`MaterialMixCallback`](MaterialMixCallback.md) | type | Live host friction or restitution mixer receiving numeric collider `userMaterialId`s (default 0). |
| [`materialMixHooks`](materialMixHooks.md) | function | Create step hooks for custom live friction/restitution mixing callbacks and 2D normal-following tangent speeds, usable directly with `step() |
| [`MaterialMixOptions`](MaterialMixOptions.md) | interface | Live host contact mixing callbacks and Box2D-style 2D normal-following tangent speeds. |
| [`replayBoxCommands`](replayBoxCommands.md) | function | `replayBoxCommands(source, initial, options?)` executes the framed Box2D (`B2RC 3.13`) or Box3D (`B3RC 2.2`) command stream on a private `st |
| [`replayBoxRecording`](replayBoxRecording.md) | function | `replayBoxRecording(source, options?)` decodes the initial 64-bit snapshot of a trusted B2RC 3.13 or B3RC 2.2 recording via `decodeBoxSnapsh |
| [`WindLoad`](WindLoad.md) | interface | Aerodynamic load and its point of application. |
| [`WindOptions`](WindOptions.md) | interface | Controls for the wind load on a moving surface. |
| [`withMaterialMix`](withMaterialMix.md) | function | Attach custom live material mixing callbacks and/or 2D normal-following tangent speeds to existing step hooks (such as `box2DContactHooks` o |

<!-- END GENERATED -->
