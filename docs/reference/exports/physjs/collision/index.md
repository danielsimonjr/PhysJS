[PhysJS Reference](../../index.md) / Collision

# Collision

<!-- BEGIN GENERATED (api-docs-gen) -->

142 public exports in category **Collision**.

| Export | Kind | Description |
| --- | --- | --- |
| [`aabbOverlap`](aabbOverlap.md) | function | Test whether two axis-aligned bounds overlap on all three axes. |
| [`addTriangleMesh`](addTriangleMesh.md) | function | Attach an indexed mesh and retain a private copy of the connectivity for vertex edits. |
| [`BodyCastHit`](BodyCastHit.md) | interface | Swept hit produced by `castBody` or `castBodyAll`. |
| [`BodyCastOptions`](BodyCastOptions.md) | interface | Options for sweeping a body's colliders through the world. |
| [`BodyMoverOptions`](BodyMoverOptions.md) | interface | Options for gathering mover contact planes directly from a single body. |
| [`BodyOverlapOptions`](BodyOverlapOptions.md) | interface | Optional hypothetical body transform and filter for `overlapBody`. |
| [`bodyPartCastOptions`](bodyPartCastOptions.md) | function | Build per-part cast options for sweeping one collider of a body. |
| [`BodyPoseOverride`](BodyPoseOverride.md) | interface | Optional hypothetical placement of a body for whole-body world queries. |
| [`BodyProjectionOptions`](BodyProjectionOptions.md) | interface | Options for projecting a point onto a single body. |
| [`BodyQueryFrame`](BodyQueryFrame.md) | type | Reference frame used to interpret a hypothetical body pose. |
| [`BodyRayOptions`](BodyRayOptions.md) | interface | Options for casting a ray directly against a single body. |
| [`BodyShapeCastOptions`](BodyShapeCastOptions.md) | interface | Options for casting a shape directly against a single body. |
| [`BodyTargetOptions`](BodyTargetOptions.md) | interface | Optional hypothetical placement of the target body for single-body queries. |
| [`castBody`](castBody.md) | function | Sweep every enabled collider attached to `body` along `displacement` (and optional rotation/trajectory) and return the earliest blocking hit |
| [`castBodyAll`](castBodyAll.md) | function | Sweep every enabled collider attached to `body` and return all obstacle hits sorted by time `fraction`, then obstacle `collider`, then `sour |
| [`castMover`](castMover.md) | function | Cast a finite mover along `translation` with Box2D/Box3D mover slop and sliding initial-contact semantics. Ignores sensors unless `excludeSe |
| [`CastOptions`](CastOptions.md) | interface | Controls for a shape cast. |
| [`castRayOnShape`](castRayOnShape.md) | function | `castRayOnShape(target, origin, direction, maxTimeOfImpact?, options?)` intersects a ray with one independently placed shape without creatin |
| [`castShapePair`](castShapePair.md) | function | Sweep two fixed-orientation shapes with independent velocities. The sweep parameter is seconds, so a long horizon does not scale the velocit |
| [`CastVisit`](CastVisit.md) | interface | Callback counts and the final clipping fraction of a finite cast. |
| [`chain2d`](chain2d.md) | function | An open polyline by default. Supply each vertex once when closed. |
| [`ChainOptions`](ChainOptions.md) | interface | Settings for a chain of connected segments. |
| [`characterContactPatches`](characterContactPatches.md) | function | Gather all contact witnesses on nearby obstacles for a translating convex mover. Normals point toward the obstacle. Each point is in the wor |
| [`characterContacts`](characterContacts.md) | function | `characterContacts(world, shape, position, options, margin)` collects one support entry per nearby collider whose surface gap to the finite  |
| [`clipVector`](clipVector.md) | function | Remove inward velocity once per active plane, in the order used by solvePlanes. |
| [`collideMover`](collideMover.md) | function | Gather current contact planes for a finite mover, sorted by collider handle. The returned offsets constrain translations from the given orig |
| [`collideMoverBody`](collideMoverBody.md) | function | Gather contact planes for a finite mover directly against a single body's enabled colliders at its current pose or a hypothetical `bodyPosit |
| [`colliderAabb`](colliderAabb.md) | function | The world bounding box of a collider, grown by `margin`. |
| [`CollisionJob`](CollisionJob.md) | interface | Input batch for a collision worker. |
| [`CollisionPlane`](CollisionPlane.md) | interface | A unit normal pointing out of the obstacle. The allowed displacements satisfy dot(normal, delta) >= offset, up to the mover tolerance. |
| [`ContactOptions`](ContactOptions.md) | interface | What `findContacts` takes. |
| [`ContactSimplexCache`](ContactSimplexCache.md) | interface | Explicit scene search hints. Kept separate from world snapshots and solver impulses. |
| [`ContactSimplexStats`](ContactSimplexStats.md) | interface | Work measured in the last scene pass, continuous step or recording replay. |
| [`convexDecomposition`](convexDecomposition.md) | function | Accept packed vertices and indexed segment pairs in 2D or triangle triples in 3D. Interprets nested shells and loops by even-odd filling. |
| [`ConvexDecompositionOptions`](ConvexDecompositionOptions.md) | type | Input options for the supported convex decomposition paths. |
| [`convexHull`](convexHull.md) | function | `convexHull(points)` computes the convex hull of a 3-D point cloud and returns a `convexPolyhedron` shape descriptor with outward triangle ` |
| [`convexPolygon`](convexPolygon.md) | function | `convexPolygon(points)` computes the convex hull of a 2-D point cloud and returns a `polygon` shape descriptor. The vertices are counter-clo |
| [`createContactSimplexCache`](createContactSimplexCache.md) | function | Cache convex search hints across contact queries or continuous steps. |
| [`createDynamicTree`](createDynamicTree.md) | function | `createDynamicTree(padding?)` creates an incremental, height-balanced AABB tree (`DynamicTree`) that indexes changing world-frame bounds in  |
| [`createQueryIndex`](createQueryIndex.md) | function | `createQueryIndex(world)` captures a fixed snapshot of the body and collider stores of `world` and returns a frozen spatial index that answe |
| [`createSimplexCache`](createSimplexCache.md) | function | `createSimplexCache()` allocates an empty warm-start cache for one convex pair: a frozen object that `shapeDistance`, `timeOfImpact`, `shape |
| [`decomposeMesh`](decomposeMesh.md) | function | Convert an indexed triangle mesh into convex `ColliderDescriptor` parts in the source frame. Each part has its own mass centre. Use the part |
| [`decomposePolygon`](decomposePolygon.md) | function | `decomposePolygon(vertices, options?)` splits one simple polygon, with optional holes, into convex `ColliderDescriptor` pieces in the source |
| [`DecompositionOptions`](DecompositionOptions.md) | interface | Shared controls for convex decomposition. |
| [`DecompositionVertices`](DecompositionVertices.md) | type | Vertex data accepted by the decomposition routines. |
| [`DynamicTree`](DynamicTree.md) | interface | Spatial index for changing bounding boxes. |
| [`FeatureProjection`](FeatureProjection.md) | interface | Nearest surface point and local feature on a scene collider. |
| [`findContacts`](findContacts.md) | function | Every contact in the world, one manifold per touching collider pair, sorted by collider handles. |
| [`frustumHull`](frustumHull.md) | function | `frustumHull(bottomRadius, topRadius, height, sides?)` returns a solid convex-polyhedron shape inscribed in a right circular frustum with th |
| [`getBodyAabb`](getBodyAabb.md) | function | Union world bounding box of all enabled colliders attached to `body`, grown by `margin`. Returns `undefined` when the body has no enabled co |
| [`getContactRecycleDistance`](getContactRecycleDistance.md) | function | `getContactRecycleDistance(world)` returns the effective threshold, in metres, for the reuse of a cached contact after a pair moves. It retu |
| [`getContactSimplexStats`](getContactSimplexStats.md) | function | `getContactSimplexStats(world)` returns a frozen `ContactSimplexStats` object with the convex search counters that the last outer contact pa |
| [`heightfield`](heightfield.md) | function | `heightfield(heights, options?)` triangulates a rectangular row-major height grid into zero-thickness `triangle` collider descriptors: two p |
| [`heightfield2d`](heightfield2d.md) | function | Construct 2D terrain segments from a 1D height sample array along +x. `NaN` heights and `holes[i] === true` omit the affected segment(s). Wh |
| [`Heightfield2dOptions`](Heightfield2dOptions.md) | interface | Settings for a 2D height field polyline along +x with heights along +y. |
| [`HeightfieldOptions`](HeightfieldOptions.md) | interface | Grid and sampling settings for a 3D height field. |
| [`ImpactOptions`](ImpactOptions.md) | interface | Bounds and tolerances for a search for first contact. |
| [`isBodyContactRecyclingEnabled`](isBodyContactRecyclingEnabled.md) | function | `isBodyContactRecyclingEnabled(world, body)` reports whether `body` has permission to reuse cached contact manifolds between steps: `true` b |
| [`isContactSimplexCachingEnabled`](isContactSimplexCachingEnabled.md) | function | `isContactSimplexCachingEnabled(world)` reports the solver-level simplex caching flag of `world`: true only when the world's solver options  |
| [`MeshDecompositionOptions`](MeshDecompositionOptions.md) | interface | Controls for decomposing a mesh. |
| [`MotionProfile`](MotionProfile.md) | interface | A differentiable offset with bounds over the full normalized interval. The caller guarantees both bounds, including between evaluated fracti |
| [`MotionTangents`](MotionTangents.md) | interface | Derivatives at the start and end with respect to the normalized sweep fraction. Omitted channels follow the constant-rate path. |
| [`MotionTrajectory`](MotionTrajectory.md) | interface | Add a prescribed offset to either or both constant-rate channels. |
| [`MotionWaypoint`](MotionWaypoint.md) | interface | A knot of a piecewise linear pivot or rotation-vector offset. Fraction zero is implicit with zero offset. Include the endpoint at one. |
| [`MoverCastOptions`](MoverCastOptions.md) | interface | Options for castMover. |
| [`MoverCastResult`](MoverCastResult.md) | interface | Result of castMover. On a miss, `fraction` equals `maxFraction` and `hit` is omitted. |
| [`MoverOptions`](MoverOptions.md) | interface | Initial orientation and query settings for a moving shape. |
| [`MoverPlane`](MoverPlane.md) | interface | Collision plane with the body and collider that constrain motion. |
| [`overlap`](overlap.md) | function | Colliders that overlap or touch `shape` placed at `position` with `rotation` (a `[w, x, y, z]` quaternion, normalized), in handle order. |
| [`overlapBody`](overlapBody.md) | function | Colliders overlapping any enabled collider attached to `body`, tested at its current pose or an optional hypothetical `position` / `rotation |
| [`OverlapVisit`](OverlapVisit.md) | interface | Number of hits visited and whether the callback terminated the query. |
| [`OverlapVisitor`](OverlapVisitor.md) | type | Continue with true or stop at the current hit with false. |
| [`PairCastHit`](PairCastHit.md) | interface | World contact and the two local surface points and outward normals at impact. |
| [`PairCastOptions`](PairCastOptions.md) | interface | *Unverified: no doc comment* |
| [`PlaneSolverResult`](PlaneSolverResult.md) | interface | Corrected displacement and results for the individual collision planes. |
| [`PointProjection`](PointProjection.md) | interface | Closest point returned by a projection. |
| [`pointQuery`](pointQuery.md) | function | `pointQuery(world, point, filter?)` returns the handles of the enabled colliders whose solid contains `point` (boundary included), in ascend |
| [`PolygonDecompositionOptions`](PolygonDecompositionOptions.md) | interface | Controls for splitting a polygon into convex pieces. |
| [`polyline3d`](polyline3d.md) | function | A 3-D polyline of zero-thickness `segment` colliders. Supply flat index pairs in `indices` or omit `indices` to connect consecutive vertices |
| [`ProjectionOptions`](ProjectionOptions.md) | interface | Point projection filter and treatment of interior points. |
| [`projectPoint`](projectPoint.md) | function | `projectPoint(world, point, filter?)` returns the closest point on the nearest scene collider, measured on the closed solid by default, with |
| [`projectPointAndGetFeature`](projectPointAndGetFeature.md) | function | `projectPointAndGetFeature(world, point, filter?)` returns the closest point on the boundary of the colliders in `world`, for a query point  |
| [`projectPointOnBody`](projectPointOnBody.md) | function | Project a world `point` directly onto a single body's enabled colliders at its current pose or a hypothetical `bodyPosition`/`bodyRotation`. |
| [`projectPointOnShape`](projectPointOnShape.md) | function | Project onto a placed shape boundary without a world. Point and normal results use world xyz even for planar shapes, like scene projections. |
| [`queryAabb`](queryAabb.md) | function | `queryAabb(world, min, max, filter?)` returns the handles of the enabled colliders whose world-frame axis-aligned bounding box overlaps the  |
| [`QueryFilter`](QueryFilter.md) | interface | Selection rules for a spatial query. |
| [`QueryIndex`](QueryIndex.md) | interface | Spatial index used to find candidates for scene queries. |
| [`raycast`](raycast.md) | function | `raycast(world, origin, direction, maxDistance?, filter?)` returns the nearest `SceneRayHit`, `{ collider, body, distance, point, normal }`, |
| [`raycastAll`](raycastAll.md) | function | `raycastAll(world, origin, direction, maxDistance?, filter?)` returns one `SceneRayHit`, `{ collider, body, distance, point, normal }`, for  |
| [`raycastBody`](raycastBody.md) | function | Cast a ray directly against a single body's enabled colliders at its current pose or a hypothetical `bodyPosition`/`bodyRotation`. Works on  |
| [`RayCastHit`](RayCastHit.md) | interface | A hit on a finite segment, including its parameter along the original translation. |
| [`RayOptions`](RayOptions.md) | interface | Ray filters and rules for rays that start inside a shape. |
| [`resetBroadphaseTree`](resetBroadphaseTree.md) | function | Discard the derived broadphase. Rebuild from the live colliders on its next use. |
| [`resolveBodyPose`](resolveBodyPose.md) | function | Resolve the solver-frame pose of `body` (optionally shifted by `-shift` before applying mass-frame offsets to preserve precision at large wo |
| [`roundedConvexHull`](roundedConvexHull.md) | function | `roundedConvexHull(vertices, borderRadius)` takes the convex hull of a 3-D point cloud, sweeps a sphere of radius `borderRadius` in metres o |
| [`roundedPolygon`](roundedPolygon.md) | function | `roundedPolygon(vertices, borderRadius)` takes a convex, counter-clockwise 2-D polygon core, sweeps a disc of radius `borderRadius` in metre |
| [`roundedTriangle`](roundedTriangle.md) | function | `roundedTriangle(vertices, borderRadius)` sweeps a sphere of radius `borderRadius` in metres over a zero-thickness triangle core and returns |
| [`sampleShapeMotion`](sampleShapeMotion.md) | function | `sampleShapeMotion(m, fraction)` evaluates the world position in metres and orientation of a `ShapeMotion` at a normalized fraction of the f |
| [`scanShapes`](scanShapes.md) | function | *Unverified: no doc comment* |
| [`SceneRayHit`](SceneRayHit.md) | interface | Scene ray result. By default strict solid interiors have no feature. |
| [`setBodyContactRecycling`](setBodyContactRecycling.md) | function | `setBodyContactRecycling(world, body, enabled)` grants or withdraws per-body permission to reuse cached contact manifolds between steps; `en |
| [`setContactRecycleDistance`](setContactRecycleDistance.md) | function | Enable moving-pair recycling within this distance. Zero turns all recycling off. |
| [`setContactSimplexCaching`](setContactSimplexCaching.md) | function | `setContactSimplexCaching(world, enabled)` turns the reuse of convex search hints in the contact pass of a simulation step on or off for `wo |
| [`setTerrainGeometry`](setTerrainGeometry.md) | function | `setTerrainGeometry(world, handles, descriptors)` replaces the geometry of a set of `triangle` or `segment2d` colliders on one body. The han |
| [`setTriangleMeshVertices`](setTriangleMeshVertices.md) | function | `setTriangleMeshVertices(world, mesh, vertices)` moves the vertices of a mesh that `addTriangleMesh` made. The triangles, the collider handl |
| [`shapeCast`](shapeCast.md) | function | `shapeCast(world, shape, origin, displacement, options?)` moves a convex shape from `origin` along `displacement` and returns the first coll |
| [`shapeCastAll`](shapeCastAll.md) | function | `shapeCastAll(world, shape, origin, displacement, options?)` moves a convex shape along `displacement` and returns the first hit with each c |
| [`shapeCastBody`](shapeCastBody.md) | function | Cast a probe `shape` directly against a single body's enabled colliders at its current pose or a hypothetical `bodyPosition`/`bodyRotation`. |
| [`ShapeCastHit`](ShapeCastHit.md) | interface | Contact information from a swept shape query. |
| [`shapeContact`](shapeContact.md) | function | `shapeContact(a, b, prediction?, options?)` returns the closest contact between two freely placed shapes, with local witnesses in both shape |
| [`ShapeContact`](ShapeContact-interface-2.md) | interface | Both witnesses in their own shape frames as well as the shared world frame. |
| [`shapeDistance`](shapeDistance.md) | function | `shapeDistance(a, b, options?)` measures two freely placed convex shapes without constructing a world and returns the unsigned distance, the |
| [`ShapeDistance`](ShapeDistance-interface-2.md) | interface | Separation and witness data for a pair of shapes. |
| [`ShapeDistanceOptions`](ShapeDistanceOptions.md) | interface | Options for a convex pair distance query. |
| [`ShapeFeature`](ShapeFeature.md) | interface | A local feature of the sharp core. Where present, interpolate the indexed descriptor vertices using weights to recover the core witness. |
| [`ShapeHit`](ShapeHit.md) | interface | Collider hit by a shape query. |
| [`ShapeImpact`](ShapeImpact.md) | interface | Distance data and time fraction at the first impact. |
| [`ShapeMotion`](ShapeMotion.md) | interface | Initial pose and travel over the query interval. |
| [`ShapePose`](ShapePose.md) | interface | Geometry and placement of a shape for a pair query. |
| [`ShapeRayHit`](ShapeRayHit.md) | interface | *Unverified: no doc comment* |
| [`SimplexCache`](SimplexCache.md) | interface | Opaque, reusable cache for one pair. Create one with createSimplexCache(). |
| [`SimplexCacheStats`](SimplexCacheStats.md) | interface | Work performed by the last completed distance or time-of-impact query. |
| [`SolvedPlane`](SolvedPlane.md) | type | Collision plane with the solver response for that plane. |
| [`solvePlanes`](solvePlanes.md) | function | Project a desired displacement onto ordered contact planes. Each plane can spend or release its own limited push as later planes change the  |
| [`SurfaceOptions`](SurfaceOptions.md) | type | Shared settings for collision surfaces. |
| [`SurfaceProjection`](SurfaceProjection.md) | interface | Nearest point on the surface even when the query is inside the solid. |
| [`SurfaceRayHit`](SurfaceRayHit.md) | interface | *Unverified: no doc comment* |
| [`SurfaceRayOptions`](SurfaceRayOptions.md) | interface | *Unverified: no doc comment* |
| [`TerrainMaterial`](TerrainMaterial.md) | type | Per-cell material overrides for terrain heightfields. |
| [`timeOfImpact`](timeOfImpact.md) | function | `timeOfImpact(a, b, options?)` sweeps two independently translating and rotating shapes over one unit of motion and returns the separation d |
| [`TranslatingShape`](TranslatingShape.md) | interface | A placed shape translating at a fixed world velocity in metres per second. |
| [`TreeHit`](TreeHit.md) | interface | Candidate reported by a spatial tree query. |
| [`triangleMesh`](triangleMesh.md) | function | `triangleMesh(vertices, indices, options?)` turns an indexed 3-D triangle soup into one zero-thickness `triangle` `ColliderDescriptor` per i |
| [`TriangleMeshBinding`](TriangleMeshBinding.md) | interface | Fixed index triples and face handles of an attached triangle mesh. |
| [`TriangleMeshOptions`](TriangleMeshOptions.md) | interface | Settings for an indexed 3D triangle mesh. |
| [`validateShape`](validateShape.md) | function | `validateShape(shape)` checks one collision shape descriptor against its `SHAPES` catalog row: a known type, no parameter outside that row,  |
| [`VhacdFillMode`](VhacdFillMode.md) | type | Select which voxels V-HACD uses when it fits convex hulls. |
| [`visitAabb`](visitAabb.md) | function | `visitAabb(world, min, max, visitor, filter?)` calls `visitor` for each collider whose bounding box overlaps the box from `min` to `max`, un |
| [`visitOverlaps`](visitOverlaps.md) | function | `visitOverlaps(world, shape, position, visitor, rotation?, filter?)` calls `visitor` for each collider that overlaps or touches a shape at a |
| [`visitPointHits`](visitPointHits.md) | function | `visitPointHits(world, point, visitor, filter?)` calls `visitor` for each collider that contains a world point, until the visitor returns `f |
| [`visitRayHits`](visitRayHits.md) | function | `visitRayHits(world, origin, translation, visitor, filter?)` calls `visitor` for each collider that the segment from `origin` to `origin + t |
| [`visitShapeHits`](visitShapeHits.md) | function | `visitShapeHits(world, shape, origin, displacement, visitor, options?)` moves a convex shape along `displacement` and calls `visitor` with t |

<!-- END GENERATED -->
