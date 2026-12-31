[PhysJS Reference](../../index.md) / Collision

# Collision

<!-- BEGIN GENERATED (api-docs-gen) -->

109 public exports in category **Collision**.

| Export | Kind | Description |
| --- | --- | --- |
| [`aabbOverlap`](aabbOverlap.md) | function | Test whether two axis-aligned bounds overlap on all three axes. |
| [`addTriangleMesh`](addTriangleMesh.md) | function | Attach an indexed mesh and retain a private copy of the connectivity for vertex edits. |
| [`CastOptions`](CastOptions.md) | interface | Controls for a shape cast. |
| [`castRayOnShape`](castRayOnShape.md) | function | Intersect an independently placed shape without creating a world. Direction can be a velocity or displacement. The limit bounds the ray para |
| [`castShapePair`](castShapePair.md) | function | Sweep two fixed-orientation shapes with independent velocities. The sweep parameter is seconds, so a long horizon does not scale the velocit |
| [`CastVisit`](CastVisit.md) | interface | Callback counts and the final clipping fraction of a finite cast. |
| [`chain2d`](chain2d.md) | function | An open polyline by default. Supply each vertex once when closed. |
| [`ChainOptions`](ChainOptions.md) | interface | Settings for a chain of connected segments. |
| [`characterContactPatches`](characterContactPatches.md) | function | Gather all contact witnesses on nearby obstacles for a translating convex mover. Normals point toward the obstacle. Each point is in the wor |
| [`characterContacts`](characterContacts.md) | function | Distance and obstacle witness for each nearby support. Keep the signed gap and physical point here, including when a character's core is ins |
| [`clipVector`](clipVector.md) | function | Remove inward velocity once per active plane, in the order used by solvePlanes. |
| [`collideMover`](collideMover.md) | function | Gather current contact planes for a finite mover, sorted by collider handle. The returned offsets constrain translations from the given orig |
| [`colliderAabb`](colliderAabb.md) | function | The world bounding box of a collider, grown by `margin`. |
| [`CollisionJob`](CollisionJob.md) | interface | Input batch for a collision worker. |
| [`CollisionPlane`](CollisionPlane.md) | interface | A unit normal pointing out of the obstacle. The allowed displacements satisfy dot(normal, delta) >= offset, up to the mover tolerance. |
| [`ContactOptions`](ContactOptions.md) | interface | What `findContacts` takes. |
| [`ContactSimplexCache`](ContactSimplexCache.md) | interface | Explicit scene search hints. Kept separate from world snapshots and solver impulses. |
| [`ContactSimplexStats`](ContactSimplexStats.md) | interface | Work measured in the last scene pass, continuous step or recording replay. |
| [`convexDecomposition`](convexDecomposition.md) | function | Accept packed vertices and indexed segment pairs in 2D or triangle triples in 3D. Interprets nested shells and loops by even-odd filling. |
| [`ConvexDecompositionOptions`](ConvexDecompositionOptions.md) | type | Input options for the supported convex decomposition paths. |
| [`createContactSimplexCache`](createContactSimplexCache.md) | function | Cache convex search hints across contact queries or continuous steps. |
| [`createDynamicTree`](createDynamicTree.md) | function | Create a dynamic AABB tree for world-space bounds. Use z=0 in the plane. |
| [`createQueryIndex`](createQueryIndex.md) | function | Capture now and retain this state until refresh. Results identify captured handles. |
| [`createSimplexCache`](createSimplexCache.md) | function | Create an empty simplex cache for shapeDistance and timeOfImpact. A cache can be reused with new poses or geometry. Failed queries leave it  |
| [`decomposeMesh`](decomposeMesh.md) | function | Indexed closed triangle mesh, including cavities and disconnected solids. |
| [`decomposePolygon`](decomposePolygon.md) | function | Split a simple polygon and optional holes into convex pieces. Consecutive vertices form the edges. The closing vertex may be omitted or repe |
| [`DecompositionOptions`](DecompositionOptions.md) | interface | Shared controls for convex decomposition. |
| [`DecompositionVertices`](DecompositionVertices.md) | type | Vertex data accepted by the decomposition routines. |
| [`DynamicTree`](DynamicTree.md) | interface | Spatial index for changing bounding boxes. |
| [`FeatureProjection`](FeatureProjection.md) | interface | Nearest surface point and local feature on a scene collider. |
| [`findContacts`](findContacts.md) | function | Every contact in the world, one manifold per touching collider pair, sorted by collider handles. |
| [`frustumHull`](frustumHull.md) | function | Inscribed regular frustum hull, centred at its volume centroid. A zero top radius gives a cone. |
| [`getContactRecycleDistance`](getContactRecycleDistance.md) | function | A zero distance permits only exact matches if recycleContacts is explicitly true. |
| [`getContactSimplexStats`](getContactSimplexStats.md) | function | Last outer contact pass. Internal solver island substeps are excluded. |
| [`heightfield`](heightfield.md) | function | Triangulate a rectangular row-major grid. Columns run along +x, rows along +z. |
| [`HeightfieldOptions`](HeightfieldOptions.md) | interface | Grid and sampling settings for a height field. |
| [`ImpactOptions`](ImpactOptions.md) | interface | Bounds and tolerances for a search for first contact. |
| [`isBodyContactRecyclingEnabled`](isBodyContactRecyclingEnabled.md) | function | Check whether a body can reuse its previous contacts. |
| [`isContactSimplexCachingEnabled`](isContactSimplexCachingEnabled.md) | function | Check the solver flag separately from manifold and impulse recycling. |
| [`MeshDecompositionOptions`](MeshDecompositionOptions.md) | interface | Controls for decomposing a mesh. |
| [`MotionProfile`](MotionProfile.md) | interface | A differentiable offset with bounds over the full normalized interval. The caller guarantees both bounds, including between evaluated fracti |
| [`MotionTangents`](MotionTangents.md) | interface | Derivatives at the start and end with respect to the normalized sweep fraction. Omitted channels follow the constant-rate path. |
| [`MotionTrajectory`](MotionTrajectory.md) | interface | Add a prescribed offset to either or both constant-rate channels. |
| [`MotionWaypoint`](MotionWaypoint.md) | interface | A knot of a piecewise linear pivot or rotation-vector offset. Fraction zero is implicit with zero offset. Include the endpoint at one. |
| [`MoverOptions`](MoverOptions.md) | interface | Initial orientation and query settings for a moving shape. |
| [`MoverPlane`](MoverPlane.md) | interface | Collision plane with the body and collider that constrain motion. |
| [`overlap`](overlap.md) | function | Colliders that overlap or touch `shape` placed at `position` with `rotation` (a `[w, x, y, z]` quaternion, normalized), in handle order. |
| [`OverlapVisit`](OverlapVisit.md) | interface | Number of hits visited and whether the callback terminated the query. |
| [`OverlapVisitor`](OverlapVisitor.md) | type | Continue with true or stop at the current hit with false. |
| [`PairCastHit`](PairCastHit.md) | interface | World contact and the two local surface points and outward normals at impact. |
| [`PairCastOptions`](PairCastOptions.md) | interface | *Unverified: no doc comment* |
| [`PlaneSolverResult`](PlaneSolverResult.md) | interface | Corrected displacement and results for the individual collision planes. |
| [`PointProjection`](PointProjection.md) | interface | Closest point returned by a projection. |
| [`pointQuery`](pointQuery.md) | function | Colliders containing `point` (boundary included), in handle order. |
| [`PolygonDecompositionOptions`](PolygonDecompositionOptions.md) | interface | Controls for splitting a polygon into convex pieces. |
| [`ProjectionOptions`](ProjectionOptions.md) | interface | Point projection filter and treatment of interior points. |
| [`projectPoint`](projectPoint.md) | function | Closest point on the closed solid. Set solid:false to search the nearest surface. |
| [`projectPointAndGetFeature`](projectPointAndGetFeature.md) | function | Nearest boundary by absolute distance, with outward normal and signed depth. |
| [`projectPointOnShape`](projectPointOnShape.md) | function | Project onto a placed shape boundary without a world. Point and normal results use world xyz even for planar shapes, like scene projections. |
| [`queryAabb`](queryAabb.md) | function | Broadphase query. May include false positives near rotated and curved shapes. |
| [`QueryFilter`](QueryFilter.md) | interface | Selection rules for a spatial query. |
| [`QueryIndex`](QueryIndex.md) | interface | Spatial index used to find candidates for scene queries. |
| [`raycast`](raycast.md) | function | The nearest collider hit by the ray from `origin` along `direction`, within `maxDistance` metres, or `undefined`. A ray starting inside a co |
| [`raycastAll`](raycastAll.md) | function | All ray intersections sorted by distance then collider handle. |
| [`RayCastHit`](RayCastHit.md) | interface | A hit on a finite segment, including its parameter along the original translation. |
| [`RayOptions`](RayOptions.md) | interface | Ray filters and rules for rays that start inside a shape. |
| [`roundedConvexHull`](roundedConvexHull.md) | function | Convex hull of a point cloud with its origin translated to the rounded volume centroid. |
| [`roundedPolygon`](roundedPolygon.md) | function | Translate a convex CCW core so its disc-swept polygon has centroid zero. |
| [`roundedTriangle`](roundedTriangle.md) | function | A solid triangle centred on its sphere-swept volume, in the input orientation. |
| [`sampleShapeMotion`](sampleShapeMotion.md) | function | Evaluate shape origin and orientation along the same path as timeOfImpact. |
| [`SceneRayHit`](SceneRayHit.md) | interface | Scene ray result. By default strict solid interiors have no feature. |
| [`setBodyContactRecycling`](setBodyContactRecycling.md) | function | Per-body permission, independent of the global threshold. Applies on the next detection. |
| [`setContactRecycleDistance`](setContactRecycleDistance.md) | function | Enable moving-pair recycling within this distance. Zero turns all recycling off. |
| [`setContactSimplexCaching`](setContactSimplexCaching.md) | function | Enable or disable simplex verification on outer contact passes. |
| [`setTerrainGeometry`](setTerrainGeometry.md) | function | Replace an ordered set of triangle or segment geometries on one body. Retain per-face material, mass mode, masks, sensors and enabled flags. |
| [`setTriangleMeshVertices`](setTriangleMeshVertices.md) | function | Move the vertices of a bound mesh in body coordinates, preserving topology and face IDs. |
| [`shapeCast`](shapeCast.md) | function | Conservative advancement using the current separating plane as a lower bound on travel. |
| [`shapeCastAll`](shapeCastAll.md) | function | First hit per collider, sorted by time fraction then collider handle. |
| [`ShapeCastHit`](ShapeCastHit.md) | interface | Contact information from a swept shape query. |
| [`shapeContact`](shapeContact.md) | function | Return the closest contact within prediction metres, including penetrating pairs. Both shapes may come directly from getColliderPose. |
| [`ShapeContact`](ShapeContact-interface-2.md) | interface | Both witnesses in their own shape frames as well as the shared world frame. |
| [`shapeDistance`](shapeDistance.md) | function | Distance and witnesses without constructing a world. Set useRadii to false to measure the cores, e.g. a capsule's centre segment. |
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
| [`timeOfImpact`](timeOfImpact.md) | function | Earliest approach of two independently translating and rotating shapes. Returns undefined if the supplied motions miss over [0,maxFraction]. |
| [`TranslatingShape`](TranslatingShape.md) | interface | A placed shape translating at a fixed world velocity in metres per second. |
| [`TreeHit`](TreeHit.md) | interface | Candidate reported by a spatial tree query. |
| [`triangleMesh`](triangleMesh.md) | function | An indexed triangle soup. Indices are flat zero-based triples. |
| [`TriangleMeshBinding`](TriangleMeshBinding.md) | interface | Fixed index triples and face handles of an attached triangle mesh. |
| [`validateShape`](validateShape.md) | function | Checks a shape against its `SHAPES` row: a known type, exactly that row's parameters, every number within its rule, and the kernel's own che |
| [`visitAabb`](visitAabb.md) | function | Visit broadphase matches in collider order until the visitor returns false. |
| [`visitOverlaps`](visitOverlaps.md) | function | Visit exact shape overlaps in collider order until the visitor returns false. |
| [`visitPointHits`](visitPointHits.md) | function | Visit colliders containing a point, including boundaries, until the visitor returns false. |
| [`visitRayHits`](visitRayHits.md) | function | Visit finite ray hits in collider order. Return -1 to ignore, 0 to stop, 1 to continue, or a positive fraction to shorten the remaining sear |
| [`visitShapeHits`](visitShapeHits.md) | function | Visit each collider's first swept hit, in collider order. The callback has the same clipping rules as visitRayHits, including for non-linear |

<!-- END GENERATED -->
