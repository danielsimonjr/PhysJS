# Captured scene queries

`createQueryIndex(world)` builds a read-only binary bounding volume hierarchy for repeated spatial queries. Each leaf holds the axis-aligned bounding box (AABB) of an enabled collider. Internal nodes bound both children. Splitting at the median on the widest centroid axis keeps the tree balanced even when boxes coincide.

```ts
import { createQueryIndex, step } from '@danielsimonjr/physjs';

const index = createQueryIndex(world);
const hit = index.raycast([0, 5, 0], [0, -1, 0], 100, { excludeSensors: true });
const nearest = index.projectPoint([1, 0, 2]);
step(world, 1 / 60);
index.refresh();
const updated = index.queryAabb([-1, 0, -1], [1, 2, 1]);
```

## Capture semantics

Creation copies the body store and collider records with `structuredClone`. The index continues to describe those exact poses, generation-tagged handles, flags and filters until `refresh()` captures the source world again. Changes made by setters, stepping, removal and snapshot restoration have no effect on the old capture. Results may identify handles that are no longer live in the source. Refresh after edits when querying current state.

The properties `time` and `steps` describe the capture. Two edits within one step can have the same clock values. Use `revision` to distinguish captures. It starts at one and increases on each successful refresh. `size` counts enabled colliders.

## Query methods

Call `raycast`, `raycastAll`, `queryAabb`, `pointQuery`, `projectPoint`, `overlap`, `collideMover` and `shapeCast` with the same arguments as the corresponding free function, omitting the world. The tree rejects branches using ray slabs, overlapping bounds or the swept shape's bounding box. Point projection visits nearer branches first and prunes any box farther away than the best projection. Surviving leaves use the standard query filters and exact shape tests. As with the direct API, `queryAabb` tests bounds only.

Predicates receive frozen copies of collider records and may run on fewer candidates or in a different order. Use pure predicates independent of call order. Results use the same handle-based tie breaking as direct queries.

Building a new capture costs a copy of the stores and a full tree rebuild. With many distinct queries over a stable scene, spatial pruning can avoid most per-collider tests. If most bounds overlap, queries may still visit every leaf. Prefer direct queries for frequent world changes with only a few lookups between them. This index is separate from the simulation broadphase.

## Convex pair distance and time of impact

Use `shapeDistance` and `timeOfImpact` to compare two shapes without a world, collider handles, mass or collision groups.

```ts
import { shapeDistance, timeOfImpact } from '@danielsimonjr/physjs';

const a = {
  shape: { type: 'circle', radius: 0.7 },
  position: [11, -2],
  displacement: [3, 4],
} as const;
const b = {
  shape: { type: 'circle', radius: 0.3 },
  position: [14, 2],
  displacement: [-0.6, -0.8],
} as const;
console.log(shapeDistance(a, b).distance); // 4 m between surfaces
console.log(shapeDistance(a, b, { useRadii: false }).distance); // 5 m between centres
console.log(timeOfImpact(a, b)?.fraction); // 2/3 of the full interval
console.log(timeOfImpact(a, b, { targetDistance: 1 })?.fraction); // 1/2
console.log(timeOfImpact(a, b, { maxFraction: 0.5 })); // undefined
```

Pass a [shape descriptor](COLLIDERS.md), optional world `position` and optional `rotation` for each operand. Position defaults to the origin and rotation defaults to identity. Both shapes must have the same dimension. Use `[angle]` in radians for 2D rotation and a nonzero wxyz quaternion for 3D. The query normalizes the quaternion. Each operand represents a single convex shape, including a segment or triangle. One operand may be a half-space. The two-half-space case throws. For a compound, mesh, chain or voxel grid, query individual pieces or use the scene queries to include filters and neighbour rules.

- `pointA` and `pointB` are world-space witness points on the two surfaces. The unit `normal` points from A toward B. Pair queries return two components in 2D and three in 3D.
- `separation` gives a signed gap in metres. A negative value indicates penetration. The unsigned `distance` clamps negative gaps to zero. Up to numerical error, `pointB - pointA = normal * separation`. For an overlap, moving B by `-separation * normal` separates the shapes. Equally close features and coincident shapes can have multiple valid witnesses and normals.
- `shapeDistance` ignores motion. Its `useRadii: false` option removes the radius swept around each core. A ball becomes a point, a capsule becomes a segment and a rounded box becomes a box. A cylinder retains its core radius. Contact skins never affect these queries.

For `timeOfImpact`, supply total world `displacement` in metres and `angularDisplacement` in radians on either shape. Both default to zero. A planar spin is `[angle]`. A spatial spin is the world axis times the angle. The shape turns at constant angular speed about a translating `pivot`, given in world coordinates at the start and defaulting to the shape position. Angles can span a full turn. With constant velocities, multiply by the interval duration before calling and multiply the returned fraction by that duration to get seconds.

The search includes both ends of `[0, maxFraction]`, with `maxFraction` in [0, 1] and defaulting to one. The first approach to within `targetDistance` metres (default zero) returns the fraction and distance fields at that pose. An initial overlap or a gap already within the target gives fraction zero, even for separating motion. `initialOverlap` indicates initial penetration beyond the 1 nm collision tolerance. A miss gives `undefined`. Conservative advancement uses up to 64 iterations for fixed orientations and 256 for rotation. Difficult grazing or many-turn sweeps can exhaust the budget and throw a `RangeError`. Split long intervals to reduce angular travel per call. Large world coordinates can limit precision in the returned world points.

## Rays from inside a solid

`raycast` and `raycastAll` count a solid containing the ray origin as a hit at distance zero by default. To find the exit, pass `{ solid: false }` in the filter object. The same option works on a captured index.

```ts
const exit = raycast(world, [0, 0, 0], [0, 1, 0], 10, { solid: false, excludeSensors: true });
```

Ray directions are normalized. Distances are in metres. Existing scene ray hits use three-component world points and normals even in 2D. A normal faces the ray origin, so negate it to get the outward surface normal on exit. A ray starting on the boundary and heading into the shape can reach the opposite wall. From inside a half-space, a parallel ray or a ray heading farther inside has no exit. Segments and triangles have no solid interior. Each collider is treated separately, so overlapping solids can yield multiple exits in distance order.

## Pair and ray measurements

The [recorded outputs](../../functions/tests/fixtures/shape-pair.json) and [test inputs](../../functions/tests/shape-pair.test.ts) use metre units. For [Box2D 3.2.0](https://github.com/erincatto/box2d/blob/v3.2.0/include/box2d/collision.h) and [Box3D 0.1.0](https://github.com/erincatto/box3d/blob/v0.1.0/include/box3d/collision.h), the distance probes start with empty simplex caches and identity rotations. They place B relative to A, call `b2ComputeShapeDistance` or `b3ShapeDistance` with radii off and on, then add A's initial position to the witnesses. The 15 pairs agree within 0.5 μm in distance and witness coordinates and 5 × 10⁻⁷ per normal component.

| Sweep | PhysJS fraction | Box2D | Box3D |
| --- | ---: | ---: | ---: |
| Two moving balls in the example | 0.666667 | 0.667500 | 0.667500 |
| Capsule side against a ball | 0.400000 | 0.401429 | 0.401429 |
| Box corner against a ball | 0.733333 | 0.735000 | 0.735000 |
| Capsule rotating through a quarter turn | 0.772363 | 0.731242 | 0.765299 |

The translational `b2ComputeTimeOfImpact` and `b3TimeOfImpact` probes hit at 5 mm penetration within 0.6 μm when starting apart. Their hit point agrees with the midpoint of the two witnesses there within 1 μm per coordinate. The native angular sweeps normalize a linear interpolation of endpoint rotations, using a planar rotation in Box2D and a quaternion in Box3D. For the rotating capsule the native gaps reach approximately −5 mm. The constant-speed PhysJS solution first touches at `acos(0.35) / (π/2)`. Tests check analytic impact fractions within 10⁻⁸ and include misses, cutoff and initial overlap.

Twenty-six Rapier 2D and 3D 0.21.0 `castRayAndGetNormal` probes with `solid=false` compare balls, capsules, boxes, rounded boxes and half-spaces at identity poses. Both direct and indexed ray hits agree within 0.3 μm in distance and 2 × 10⁻⁷ per normal component. For a unit sphere, origin (0.25, 0.4, −0.2) and direction (0, 0.8, 0.6), `b3RayCastHollowSphere` gives the same 0.6817596 m exit and an outward normal, opposite to the PhysJS and Rapier convention.

## Dynamic broadphase

Set `solver: { broadphase: 'tree' }` on a world or in a JSON/YAML scenario to select the incremental AABB tree. The default is `'sweep'`. This selection affects `findContacts`, discrete stepping and continuous collision detection. Direct scene queries and captured indexes keep their own traversal.

At each contact search the tree synchronizes enabled leaves with current world bounds, including the requested contact margin. It uses 0.05 m additional padding for insertion. A leaf moving inside its proxy updates the exact bounds without moving in the tree. Each branch stores the union of descendant bounds and the bitwise OR of membership masks. Height balancing keeps coincident and ordered insertions from forming a linear chain. Only dynamic bodies and sensors initiate queries. Each pair passes the same two-way mask, body and joint tests as the sweep. Results are sorted by collider handles before generating manifolds.

The tree is a derived cache. Restoring an earlier snapshot, changing a filter or reusing a body slot is safe because each search updates exact bounds, masks and handles. A new world copy can rebuild the tree. Continuous collision detection constructs a separate tree from each trial's swept bounds including rotation. Its narrowphase still computes impact times from the actual motion.

## Independent tree queries

Use `createDynamicTree(padding)` without a world for custom broadphase work. IDs are safe integers. Bounds and displacements have three components, with Z zero for a planar query. Membership and query masks are unsigned 32-bit integers. A match needs one common bit. Both default to all bits set.

```ts
import { createDynamicTree } from '@danielsimonjr/physjs';

const tree = createDynamicTree(0.1);
const bounds = { min: [1, -1, 0], max: [2, 1, 0] } as const;
tree.upsert(7, bounds, 4);
const hits = tree.raycast([0, 0, 0], [4, 0, 0], 4);
console.log(hits[0]); // { id: 7, fraction: 0.25 }
tree.remove(7);
```

- `upsert` copies the bounds and returns true on insertion or reinsertion. `remove` reports whether the ID existed.
- `query(bounds, mask?)` returns overlapping IDs in ascending order. Touching counts.
- `raycast(origin, translation, mask?)` and `cast(bounds, translation, mask?)` use a finite translation and return all hits in order of first entry, with ties by ID. Initial overlap gives fraction zero. These are exact AABB tests. Actual shapes can miss inside their boxes.
- `size` counts leaves. `stats()` reports height, node count, maximum sibling height difference and summed surface area relative to the root. The ratio is zero for a root of zero area. `rebuild()` splits at medians and resets proxy padding. It can help when formerly large leaves have shrunk.

## Comparison run

After building, run `node examples/benchmark-broadphase.mjs`. The [benchmark](../../examples/benchmark-broadphase.mjs) checks identical contact manifolds, discards five warmup calls and times twenty searches for each layout. The table gives median milliseconds from one run on Linux x86-64 with Node 24.22.3. All scenes use spheres on a grid. Pose edits and result comparisons are outside the timed intervals.

| Layout | Spheres | Manifolds | Sweep (ms) | Tree (ms) |
| --- | ---: | ---: | ---: | ---: |
| Moving, separated | 1600 | 0 | 8.125 | 8.955 |
| Moving, overlapping | 64 | 112 | 3.445 | 3.442 |
| Sleeping | 1600 | 0 | 9.093 | 9.050 |
| 95% static | 1600 | 0 | 8.509 | 6.138 |

The mostly static layout benefited most from limiting query initiators. The moving, separated grid ran faster with the default sweep. Measure representative content before selecting a broadphase.
