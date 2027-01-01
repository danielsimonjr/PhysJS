[PhysJS Reference](../../index.md) / Core Types

# Core Types

<!-- BEGIN GENERATED (api-docs-gen) -->

66 public exports in category **Core Types**.

| Export | Kind | Description |
| --- | --- | --- |
| [`Aabb`](Aabb.md) | interface | An axis-aligned bounding box, world frame, metres. |
| [`BodyDescriptor`](BodyDescriptor.md) | interface | What `addBody` takes. Every field but `type` is optional. |
| [`BodyEvent`](BodyEvent.md) | interface | A body fell asleep or woke up. |
| [`BodyHandle`](BodyHandle.md) | type | Opaque, generation-tagged body handle. A removed body's handle stays invalid. |
| [`BodySolverOptions`](BodySolverOptions.md) | interface | Contact response and constraint solver work requested by a dynamic body. |
| [`BoxShape`](BoxShape.md) | interface | A box centred on the body frame. |
| [`Capsule2dShape`](Capsule2dShape.md) | interface | A stadium along local +Y (2-D). |
| [`CapsuleShape`](CapsuleShape.md) | interface | A capsule along local +Y. Total height is `2 * (halfHeight + radius)`. |
| [`ChainCornerPolicy`](ChainCornerPolicy.md) | type | How discrete contacts are assigned to adjacent one-sided segments. |
| [`ChainHandle`](ChainHandle.md) | type | An attached one-sided chain. Handles are unique within their world. |
| [`ChainRecord`](ChainRecord.md) | interface | Body-local chain topology. Segment i starts at vertex i. |
| [`CircleShape`](CircleShape.md) | interface | A disc (2-D). |
| [`ColliderDescriptor`](ColliderDescriptor.md) | interface | What `addCollider` takes. |
| [`ColliderHandle`](ColliderHandle.md) | type | Opaque collider handle, unique within its world. |
| [`ColliderMassProperties`](ColliderMassProperties.md) | interface | Fixed mass properties in the collider's own geometry frame. |
| [`ColliderRecord`](ColliderRecord.md) | interface | A stored collider and its mass properties from MathTS `massProperties`. |
| [`ConeShape`](ConeShape.md) | interface | Apex at +1.5 half-heights and base at -0.5 half-heights, with mass centroid at the origin. |
| [`ContactEventThresholds`](ContactEventThresholds.md) | interface | Limits that control contact event reporting. |
| [`ContactForceEvent`](ContactForceEvent.md) | interface | Normal forces acting on collider B over one solver step, in newtons. |
| [`ContactManifold`](ContactManifold.md) | interface | The contact between two colliders. |
| [`ContactPoint`](ContactPoint.md) | interface | One point of a contact manifold. |
| [`ConvexPolyhedronShape`](ConvexPolyhedronShape.md) | interface | Solid convex hull of at least four noncoplanar local points. |
| [`CylinderShape`](CylinderShape.md) | interface | Local +Y axis, centred on its mass centroid. |
| [`GroupMask`](GroupMask.md) | type | Unsigned 32-bit integer or unsigned 64-bit bigint bitmask. |
| [`HalfSpace2dShape`](HalfSpace2dShape.md) | interface | Closed half-plane through the local origin, with a two-component outward normal. |
| [`HalfSpaceShape`](HalfSpaceShape.md) | interface | Closed half-space through the local origin. The normal points into free space. |
| [`HeightfieldHandle`](HeightfieldHandle.md) | type | Opaque handle to a live editable 2D or 3D heightfield on a body. |
| [`HeightfieldMaterial`](HeightfieldMaterial.md) | type | Material properties applied to one or more heightfield cells. |
| [`HeightfieldRecord`](HeightfieldRecord.md) | interface | Stored state of a live 2D or 3D heightfield attached to a body. |
| [`HitEvent`](HitEvent.md) | interface | A solved impact, reported at the fastest approaching point of a manifold. |
| [`InteractionGroups`](InteractionGroups.md) | interface | Two-way collision or solver filter. Each mask may be an unsigned 32-bit `number` (`0..0xffffffff`) or an unsigned 64-bit `bigint` (`0n..0xff |
| [`JointAxisControl`](JointAxisControl.md) | interface | Control settings for a single joint axis. |
| [`JointAxisControls`](JointAxisControls.md) | type | Per-axis control settings for a joint. |
| [`JointAxisMotor`](JointAxisMotor.md) | interface | A bounded speed command or implicit spring-damper for one coordinate. |
| [`JointConstraintTuning`](JointConstraintTuning.md) | interface | Soft constraint spring tuning stored on a joint. |
| [`JointDescriptor`](JointDescriptor.md) | interface | What `addJoint` takes. |
| [`JointEventThresholds`](JointEventThresholds.md) | interface | Non-destructive joint event thresholds stored on a joint. |
| [`JointHandle`](JointHandle.md) | type | Opaque joint handle, unique within its world. |
| [`JointRecord`](JointRecord.md) | interface | A stored joint. Local vectors are in each body's frame. |
| [`JointThresholdEvent`](JointThresholdEvent.md) | interface | A joint reaction met or exceeded its configured force or torque threshold. |
| [`MaterialRules`](MaterialRules.md) | type | Combination rules for contact materials. |
| [`NumericInput`](NumericInput.md) | type | A vector or quaternion given as numbers: an array or a typed array. |
| [`NumericOutput`](NumericOutput.md) | interface | A caller-supplied output buffer: an array or a typed array. |
| [`PairEvent`](PairEvent.md) | type | An overlap transition, impact or contact force. |
| [`PhysicsEvent`](PhysicsEvent.md) | type | Any event. |
| [`PolygonShape`](PolygonShape.md) | interface | A convex polygon, counter-clockwise, with its centroid at the body origin (2-D). |
| [`RayHit`](RayHit.md) | interface | The nearest collider a ray hits. |
| [`RectangleShape`](RectangleShape.md) | interface | A rectangle centred on the body frame (2-D). |
| [`RoundedBoxShape`](RoundedBoxShape.md) | interface | A box swept by a sphere. Half extents describe the inner box. |
| [`RoundedConeShape`](RoundedConeShape.md) | interface | A sphere-swept cone on local Y, centred on its rounded volume centroid. |
| [`RoundedConvexPolyhedronShape`](RoundedConvexPolyhedronShape.md) | interface | A sphere-swept convex hull with vertices relative to the final centroid. |
| [`RoundedCylinderShape`](RoundedCylinderShape.md) | interface | A local Y cylinder swept by a sphere. Both dimensions describe the core. |
| [`RoundedPolygonShape`](RoundedPolygonShape.md) | interface | A counter-clockwise convex core swept by a disc, centred on the final centroid. |
| [`RoundedRectangleShape`](RoundedRectangleShape.md) | interface | A rectangle swept by a disc. Half extents describe the inner rectangle. |
| [`RoundedTriangleShape`](RoundedTriangleShape.md) | interface | A solid obtained by sweeping a sphere over a non-collinear triangular core. |
| [`Segment2dShape`](Segment2dShape.md) | interface | A two-sided line segment without thickness (2-D). |
| [`SegmentShape`](SegmentShape.md) | interface | A zero-thickness 3-D segment with two endpoints in shape coordinates. |
| [`ShapeDescriptor`](ShapeDescriptor.md) | type | A shape in the `SHAPES` catalog. The `type` field selects the geometry and its fields. |
| [`SphereShape`](SphereShape.md) | interface | A ball. |
| [`TriangleShape`](TriangleShape.md) | interface | One two-sided triangle without thickness (3-D). |
| [`VoxelBlock`](VoxelBlock.md) | interface | A packed box. The integer upper bound is exclusive. Each hidden face patch is an axis, a sign and two bounding corners in box-local metres. |
| [`VoxelGridHandle`](VoxelGridHandle.md) | type | Signed integer grid coordinates are relative to a body-local origin. |
| [`VoxelGridRecord`](VoxelGridRecord.md) | interface | Stored voxel grid and its collider associations. |
| [`VoxelSettings`](VoxelSettings.md) | type | Shared material and interaction settings for a sparse grid's packed solids. |
| [`World`](World.md) | interface | A simulation world. Create with `createWorld`; change through PhysJS functions. |
| [`WorldOptions`](WorldOptions.md) | interface | What `createWorld` takes. |

<!-- END GENERATED -->
