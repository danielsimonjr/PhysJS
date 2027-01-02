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

Call `raycast`, `raycastAll`, `queryAabb`, `pointQuery`, `projectPoint`, `projectPointAndGetFeature`, `overlap`, `collideMover` and `shapeCast` with the same arguments as the corresponding free function, omitting the world. The tree rejects branches using ray slabs, overlapping bounds or the swept shape's bounding box. Point projection visits nearer branches first and prunes any box farther away than the best projection. Surviving leaves use the standard query filters and exact shape tests. As with the direct API, `queryAabb` tests bounds only.

Both live and captured queries accept `flags`, a bitwise OR of `QueryFilterFlags` values. For example, `{ flags: QueryFilterFlags.ONLY_KINEMATIC | QueryFilterFlags.EXCLUDE_SOLIDS }` finds sensors attached to position- or velocity-controlled bodies. Use `ONLY_DYNAMIC`, `ONLY_FIXED`, `EXCLUDE_DYNAMIC`, `EXCLUDE_FIXED`, `EXCLUDE_KINEMATIC` or `EXCLUDE_SENSORS` to restrict other sets. Fixed means PhysJS `static`. All restrictions including `types`, `groups`, `excludeSensors` and predicates apply together. Excluding both solids and sensors yields no results. Unknown flag bits throw.

The [Rapier 2D and 3D 0.21.0 reference](../../functions/tests/fixtures/rapier-interaction.json) casts a 20 m ray through eight balls with all body-pair masks set to zero. Each of four body types carries a solid and a sensor on separate bodies. PhysJS matches the selected handles for all 32 exclusion masks in both dimensions. The same masks apply to shape casts, point and bounding-box queries. Pair masks and event subscriptions do not affect these queries.

Predicates receive frozen copies of collider records and may run on fewer candidates or in a different order. Use pure predicates independent of call order. Results use the same handle-based tie breaking as direct queries.

Building a new capture costs a copy of the stores and a full tree rebuild. With many distinct queries over a stable scene, spatial pruning can avoid most per-collider tests. If most bounds overlap, queries may still visit every leaf. Prefer direct queries for frequent world changes with only a few lookups between them. This index is separate from the simulation broadphase.

## Sweeping through multiple colliders

Use `shapeCastAll(world, shape, origin, displacement, options?)` to get the first hit on **each collider**, sorted by time fraction then collider handle. It accepts the same filters, motion, sliding and gap options as `shapeCast`. Every hit includes both witnesses, the obstacle normal and the distance travelled by the pivot. Fractions distinguish impacts even on a pure rotation when every pivot distance is zero. A path that leaves and returns to a collider reports it only once. For a ray, `raycastAll` sorts by distance then handle.

To stop or shorten a search while it runs, use a visitor. As with other queries you can call the free function with a world or the method on an index captured earlier.

```ts
import { visitRayHits, type RayCastHit } from '@danielsimonjr/physjs';

let nearest: RayCastHit | undefined;
const scan = visitRayHits(world, [0, 0], [12, 0], (hit) => {
  if (hit.distance < 0.2) return -1;
  if (!nearest || hit.fraction < nearest.fraction) nearest = hit;
  return hit.fraction;
});

const probe = { type: 'circle', radius: 0.25 } as const;
const hits = index.shapeCastAll(probe, [0, 0], [12, 0], { linearSlop: 0.005 });
const occupied = index.visitOverlaps(probe, [0, 0], () => false).stopped;
```

`visitRayHits(origin, translation, visitor, options?)` takes a finite nonzero **translation**. It adds `fraction` to the usual scene ray hit, including the optional surface features. `visitShapeHits(shape, origin, displacement, visitor, options?)` passes a `ShapeCastHit`. Both callbacks receive hits in collider handle order. That order can differ from the order of impact. Every fraction refers to the full original cast.

| Callback return | Effect on later candidates |
| --- | --- |
| `-1` | Ignore this hit and continue. |
| `0` | Accept this hit and stop immediately. |
| A number strictly between 0 and 1 | Accept this hit and limit later tests to that fraction or the existing shorter bound. |
| `1` | Accept this hit and continue within the current bound. |

Use `hit.fraction` to clip at an accepted hit. Returning a smaller bound cannot recall earlier callbacks. The result reports `visited` callbacks, `accepted` responses other than −1, the final `maxFraction` and whether the callback `stopped` the search. Stopping sets the bound to zero. Other return values throw.

Pass `skipInitial: true` on a scene ray or sweep to omit all zero-time hits, including touches. This reproduces the initial-hit policy of the Box closest-ray helpers. It skips that collider without searching for a later re-entry. A positive ray exit from `solid: false` still qualifies. The default retains time-zero hits and PhysJS normals.

The overlap methods `visitOverlaps(shape, position, visitor, rotation?, filter?)`, `visitPointHits(point, visitor, filter?)` and `visitAabb(min, max, visitor, filter?)` call `visitor(collider, body)`. Return `true` to continue or `false` to stop. They report `visited` and `stopped`. The AABB method checks collider bounds, so a positive result can require an exact shape test.

Use synchronous callbacks and keep the scene fixed for the duration of a query. Stopping avoids later exact tests. The index still gathers candidate handles before testing, and sliding can prefilter neighbours. These callbacks report individual PhysJS colliders. For native shape IDs, material slots and triangle or compound child indices, use the [Box scene queries](DIAGNOSTICS.md#querying-native-shapes-across-frames).

### Native visitor checks

The [world cast trace](../../functions/tests/fixtures/box-cast-hits.txt) and [overlap trace](../../functions/tests/fixtures/box-overlap-hits.txt) use Box2D 3.2.0 and Box3D 0.1.0. The [tests](../../functions/tests/cast-visitors.test.ts) reconstruct five static balls of radius 0.5 m. The probes cast rays, 0.25 m balls and vertical capsules with a 0.5 m core and 0.25 m radius. The paths run 12 m along x, back along x, diagonally from y = 0.45 to −0.45 m and forward with a category mask. The shape casts use 5 mm linear slop.

Across the 24 full casts, all 100 targets and initial-hit decisions agreed. The 88 positive hits differed by less than 9 × 10⁻⁸ in fraction, 5.3 × 10⁻⁷ m per obstacle witness coordinate and 5 × 10⁻⁷ per normal component. For the 12 initial hits, Box supplied zero normals and sometimes a witness midpoint. PhysJS kept its unit normals and surface witnesses. Both versions skipped the initial ball in their closest-ray result.

The tests also compare the closest remaining target after ignoring one ID and initial hits, results within a 0.36 clip, immediate stop counts and point, ball, box and filtered capsule overlaps. Native callback order is unspecified. For example, on the reverse ray Box2D visited target 0 first and Box3D visited target 3 first. Compare target sets and final closest hits across engines. Stopping on the first callback can select a different target.

## Nearest surfaces and local features

Use `projectPoint(world, point, { solid: false })` to find the nearest boundary. By default an interior point projects to itself. The boundary search compares absolute distances to individual colliders, including when a point lies inside several of them. Ties use the smaller handle. This also means it can return a shared surface inside a compound, voxel grid or decomposed mesh.

Call `projectPointAndGetFeature(world, point, filter?)` to get the boundary point, outward unit normal, local feature and signed distance. Both methods also work on a captured index. Without a world, `projectPointOnShape({ shape, position?, rotation? }, point)` takes the same placement as `shapeDistance` and returns the same surface data without handles.

```ts
import {
  addBody, addCollider, createQueryIndex, createWorld, projectPointOnShape,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2 });
const shape = { type: 'roundedRectangle', halfExtents: [1, 0.5], borderRadius: 0.25 } as const;
addCollider(world, addBody(world, { type: 'static' }), { shape, density: 1 });
const index = createQueryIndex(world);
const p = [0.9, 0.1];
console.log(index.projectPoint(p)!.distance); // 0
const nearest = index.projectPointAndGetFeature(p)!;
console.log(nearest.point, nearest.signedDistance); // [1.25, 0.1, 0], about -0.35 m
console.log(projectPointOnShape({ shape }, p).feature); // { type: 'face', id: 0 }
const exit = index.raycast(p, [1, 0], 3, { solid: false, features: true });
console.log(exit?.feature); // { type: 'face', id: 0 }
```

- `distance` is nonnegative. `signedDistance` is negative inside, zero on the boundary and positive outside. For a boundary projection, the original query point equals `point + signedDistance * normal` up to rounding. A segment or an unrounded triangle has no interior volume. Its normal points toward the sample when off the sheet. As in other scene queries, vectors in the result are xyz triples even in 2D.
- `point` and `normal` use the world frame. `localPoint` is relative to the shape origin, including the effect of its border. A feature identifies the underlying core. On a rounded shape the projection offsets the core witness by the border radius along the outward normal. For shapes with explicit vertices, `feature.vertices` indexes the descriptor's local vertices. Interpolate them with the corresponding `feature.weights` to recover the core witness.
- With `features: true`, `raycast` and `raycastAll` add `localPoint` and `feature` on surface hits. Under the default convention a solid ray starting strictly inside returns no feature. A hollow ray finds the exit and retains the usual ray normal facing the origin, opposite the outward normal on exit.
- The optional query flags and ordinary filters apply independently of pair masks, contact skins and solver activity. A projection treats one-sided chain segments as geometric segments. Ray hits still obey their front side. The first projection on a hull builds local face and edge data, shared by later queries on the same immutable shape. Editing the geometry replaces this data. Refresh a captured index to see the edit.

### Feature numbering

Use `type` and `id` together within the current shape. A geometry edit or reordering vertices can change feature IDs. Points on a symmetry axis or equally near several surfaces can have multiple correct projections. PhysJS chooses one deterministically.

| Shape or core | Local convention |
| --- | --- |
| Circle, sphere, capsule or half-space | Face 0 |
| Rectangle or box | Positive faces follow x, y, z from zero. Negative faces follow in the same order. Vertex ID bits 1, 2 and 4 mark negative x, y and z. A box edge uses four times the sign bits of the two fixed axes plus the index of its free axis. |
| Polygon or segment | Polygon face i joins vertex i to the next vertex cyclically. Segment face 0 is the right side and face 1 is the left. |
| Triangle | Face 0 follows the right-hand rule applied to the vertex order. Face 1 is the reverse. Edge i runs from i to the next vertex cyclically. |
| Convex polyhedron | A face takes the first triangle ID on the same support plane. Interpolation uses the triangle containing the witness. Only edges between distinct support planes get edge IDs. |
| Cylinder or cone | Face 0 is the side, 1 is the base and 2 is the cylinder top. Rim edges are 0 at the base and 1 at the top. The cone apex is vertex 0. |

### Rapier projection measurements

The [Rapier 0.21.0 captures](../../functions/tests/fixtures/rapier-projections.csv) contain 88 planar and 221 spatial cases covering all 21 shapes. Each uses an isolated collider. A hollow ray starts at the query point and travels up to 20 m toward the origin. The [tests](../../functions/tests/projection.test.ts) align cone origins to account for the difference between mid-height and volume centroid. All 309 inside flags and ray-hit decisions agree, including 43 interior starts.

| Geometry | Largest point difference | Largest unsigned distance difference | Largest ray distance difference |
| --- | ---: | ---: | ---: |
| 202 cases without an added border | < 0.15 µm | < 0.11 µm | < 2.1 µm |
| 107 cases with a 0.2 m border | < 16.60 mm | < 0.81 mm | < 1.6 mm |

For the largest point difference, the rounded box has unit core half-extents. From (1.85, 1.65, 1.95) m the exact witness lies 0.2 m along the unit direction from the corner (1, 1, 1) toward the sample. PhysJS agrees with this analytical construction within 10⁻¹² m. The native point differs by 16.596 mm.

The two implementations agree on all 168 projection feature kinds and 140 ray feature kinds identified by Rapier. With vertex-only input, nine point IDs differ on the octahedral hull because of mesh enumeration. Importing the original triangles matches all 17 octahedron samples and all 168 known projection IDs across the original suite. The default IDs differ on all 28 box and rectangle rays. With `rayConvention: 'rapier'`, all 140 known ray IDs agree. For example, Rapier's positive x face is 0 for projection and 3 for an entering ray. PhysJS uses 0 for both by default. Rapier reported unknown features in the other samples, including rounded shapes. These bounds refer to the measured poses only.

### Preserving convex mesh order

Set `indices` on `convexPolyhedron` or `roundedConvexPolyhedron` to preserve an imported triangulation. Supply one triple of zero-based vertex indices per triangle, wound counterclockwise as viewed from outside. Keep the imported vertex order. The triangles must describe a closed, connected, convex surface and reference every vertex. Each edge needs a mate in the opposite direction. Repeated vertices, degenerate triangles, invalid indices and inward faces are rejected. Omit `indices` for an ordinary convex hull of a point cloud.

```ts
import { projectPointOnShape } from '@danielsimonjr/physjs';

const surface = projectPointOnShape({
  shape: {
    type: 'convexPolyhedron',
    vertices: [[1,0,0], [-1,0,0], [0,1,0], [0,-1,0], [0,0,1], [0,0,-1]],
    indices: [[5,1,2], [5,2,0], [4,0,2], [4,2,1],
              [3,4,1], [3,1,5], [3,5,0], [3,0,4]],
  },
}, [2,2,2]);
console.log(surface.feature); // face 2 with the weights of vertices 4, 0, 2
```

For indexed hulls, vertices retain their input IDs. Each directed triangle walk assigns the next ID to each new undirected edge. An internal diagonal still occupies its slot, but projecting onto it identifies the surrounding face. Coplanar triangles share a facet ID in order of first appearance. Interpolation weights correspond to the returned triangle's vertex list. A different triangle order can change these IDs without changing the surface.

The [ordered hull tests](../../functions/tests/indexed-hull.test.ts) use [208 Rapier 3D measurements](../../functions/tests/fixtures/rapier-hull-features.json) on an octahedron, a tetrahedron, a cuboid and an irregular hull. Each was queried with its original and a reordered triangulation. All feature types and IDs agreed. The largest boundary point difference was below 0.1 µm. The comparison covers sharp convex surfaces. Separate PhysJS tests exercise rounded mass, saved indices and restoration.

### Rays on independent shapes

`castRayOnShape` accepts the same placed geometry as `projectPointOnShape`. It returns the first hit on the ray `origin + direction * t` up to and including the supplied maximum t. It returns `undefined` on a miss. The default limit is positive infinity. Use a displacement and limit 1 for a segment or a velocity and a time limit in seconds for a constant-speed point.

```ts
import { castRayOnShape } from '@danielsimonjr/physjs';

const hit = castRayOnShape(
  { shape: { type: 'rectangle', halfExtents: [1, 0.5] }, position: [4, 0] },
  [0, 0],
  [6, 0],
  1,
  { features: true, rayConvention: 'rapier' }
);
console.log(hit?.timeOfImpact, hit?.distance, hit?.feature?.id); // 0.5, 3, 0
```

`distance` is measured in metres. The scene and index methods `raycast` and `raycastAll` continue to take a distance limit in metres. Multiply the maximum t by the direction length for the equivalent positive distance limit. The direct query also accepts a limit of zero. A nonzero direction with finite components and representable length is required. All returned vectors have three components.

The optional `rayConvention: 'rapier'` applies to direct, scene and indexed rays. On sharp rectangles and boxes, the ray face IDs are 0, 1, 2 for negative x, y, z and 3, 4, 5 for positive x, y, z. This rule also leaves ID 2 unused in 2D. Set `features: true` to include the ID. For a solid ray starting strictly inside, a box reports the first forward exit face with a zero normal and a capsule returns face 0 with a zero normal. A circle or sphere uses the inward radial normal, or zero at its centre. The returned point is still the ray origin. For a boundary witness request `solid: false`. The convention leaves other geometries and point projections unchanged. Exact grazing and tied exits can select different features across engines.

The [direct ray tests](../../functions/tests/shape-ray.test.ts) replay [360 Rapier 0.21.0 queries](../../functions/tests/fixtures/rapier-rays.csv) on boxes, balls and capsules at identity and in transformed frames. Each native world query was also checked by a direct collider cast. All 240 hits, 120 misses and 240 returned feature IDs matched. The largest absolute difference was below 4.63 × 10⁻⁷ in t and 6.51 × 10⁻⁷ in any normal component.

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

For `timeOfImpact`, supply total world `displacement` in metres and `angularDisplacement` in radians on either shape. Both default to zero. A planar spin is `[angle]`. A spatial spin is the world axis times the angle. With `angularDisplacement`, the shape turns at constant angular speed about a translating `pivot`, given in world coordinates at the start and defaulting to the shape position. Angles can span a full turn. With constant velocities, multiply by the interval duration before calling and multiply the returned fraction by that duration to get seconds.

The search includes both ends of `[0, maxFraction]`, with `maxFraction` in [0, 1] and defaulting to one. The first approach to within `targetDistance` metres (default zero) returns the fraction and distance fields at that pose. By default, an initial overlap or a gap already within the target gives fraction zero, even for separating motion. `initialOverlap` indicates initial penetration beyond the 1 nm collision tolerance. A miss gives `undefined`. Conservative advancement uses up to 64 iterations for fixed orientations and 256 for rotation. Difficult grazing or many-turn sweeps can exhaust the budget and throw a `RangeError`. Split long intervals to reduce angular travel per call. Large world coordinates can limit precision in the returned world points.

### Relative velocity and local witnesses

Use `castShapePair` for fixed orientations and two world velocities in metres per second. It searches the closed interval from zero to `maxTimeOfImpact` seconds, which defaults to one. A hit includes the same world witnesses and normal as `shapeDistance`, plus points and outward normals in the respective local frames at impact. Local points are computed before adding the common world translation. This preserves small features when the coordinates are large.

```ts
import { castShapePair } from '@danielsimonjr/physjs';

const shape = { type: 'circle', radius: 0.5 } as const;
const hit = castShapePair(
  { shape, position: [0, 0], velocity: [4, 0] },
  { shape, position: [8, 0], velocity: [2, 0] },
  { maxTimeOfImpact: 4 }
);
console.log(hit?.timeOfImpact, hit?.localPointB); // 3.5 seconds, [-0.5, 0]
```

For both `castShapePair` and `timeOfImpact` (as well as scene `shapeCast`, `shapeCastAll`, `visitShapeHits` and `QueryIndex` casts), set `stopAtPenetration: false` (or `slide: true` on scene casts) to ignore initial contact at rest or moving apart. An initial approach still reports zero. On rotating and curved paths, an initially separating overlap continues to be ignored across iterations until the shapes clear or turn back to closing; a waypoint reversal or turning point can produce a later hit. The rotational search uses the closing velocity at the current witnesses. While the pair still overlaps and does not approach, the search advances by at least 1/64 of the current sweep interval. A separation and return within that step can go undetected. For relative translation, the gap between the samples is at most `acceleration * step² / 8`. Use an upper bound on relative acceleration and measure the step in normalized sweep time.

#### Rapier velocity cast comparison

The [two-body tests](../../functions/tests/velocity-casts.test.ts) compare 576 Rapier 0.21.0 casts in 2D and 3D. A ball approaches, departs or travels with another ball, box or capsule. Two horizons, two target distances, both penetration policies and four starting gaps exercise the time and local frames. With `convention: 'rapier'`, all 216 hits and 360 misses matched. Of the hits, 120 occurred at the start. Peak time differences stayed below 137 µs. Peak component differences were below 8.79 mm for the local points and 0.000366 for the local normals.

The default `'surface'` convention reports unit normals and surface witnesses, including 24 stationary cases that the native support-map cast skipped. It also matches the analytic approach times to 10 decimal places for these trials. The Rapier option skips stationary support-map casts and scales the two local normals and points for balls starting inside the target by their centre distance divided by the sum of the radii and the target distance. World fields keep their geometric meaning with either convention. The comparisons cover radial approaches. Tangent hits and ambiguous features can choose other witnesses.

### Cubic pivot and rotation paths

Give `timeOfImpact`, `sampleShapeMotion`, `shapeCast` or an indexed cast a `tangents` object to describe a cubic Hermite path. Each channel has two vectors, the derivatives at the start and end with respect to the normalized fraction from 0 to 1. For a duration T in seconds, multiply physical endpoint velocities in metres per second by T. `displacement` and `angularDisplacement` continue to specify net changes. A channel omitted from `tangents` moves at a constant rate.

```ts
import { sampleShapeMotion, timeOfImpact, type ShapeMotion } from '@danielsimonjr/physjs';

const moving: ShapeMotion = {
  shape: { type: 'circle', radius: 0.25 },
  displacement: [4, 0],
  tangents: { linear: [[4, 4], [4, -4]] },
};
const stationary = { shape: moving.shape, position: [2, 1] };
console.log(sampleShapeMotion(moving, 0.5).position); // [2, 1]
console.log(timeOfImpact(moving, stationary)?.fraction); // about 0.376
```

Here x = 4t and y = 4t(1 − t). At constant velocity along the chord the circle misses the target. With an acceleration of a over duration T, choose tangents Δx − aT²/2 and Δx + aT²/2. Both shapes may move independently, including returning to the starting position during the interval.

Use `tangents.angular` for a planar angle or a spatial rotation vector relative to the initial orientation, in radians. The world rotation vector starts at zero. Its quaternion exponential multiplies the initial orientation on the left. For changing 3D axes the input is the derivative of that vector. Compute world angular velocity by applying the left Jacobian of the exponential map and dividing by duration. For fixed axes the derivative already gives the angular velocity times duration. Endpoint rotation blending with `endRotation` and translational `canEncroach` queries cannot be combined with these tangents.

The cast reports elapsed fraction and integrated pivot travel in metres. An offset shape can cross an obstacle as it rotates around a stationary pivot, giving positive fraction and zero travel. Broadphase bounds include paths with zero net displacement. The narrowphase bounds velocity and acceleration using the derivative control points and the rotational arc. As in other sweeps, conservative advancement can exhaust its iteration budget on long, nearly grazing motion. Split very long paths into shorter intervals with rescaled tangents.

The [path tests](../../functions/tests/cubic-sweep.test.ts) replay [96 Rapier 0.21.0 observations](../../functions/tests/fixtures/rapier-cubic.csv). An independent program sampled a box and ball in each dimension at intervals of 1/2048, evaluating the path by Bézier subdivision and testing intersection with Rapier. It bisected each first overlap bracket 32 times. All 47 hits and 49 misses agreed. Fraction differences were below 6.04 × 10⁻⁸ in 2D and 4.32 × 10⁻⁸ in 3D. This measures the selected trajectories. A discrete reference scan could miss a shorter contact between samples. Separate tests solve a parabolic crossing, pivot travel, a rotation reversal, a moving half-space and a two-body return path analytically.

### Prescribed nonlinear trajectories

Use `trajectory` for a sweep driven by an analytic path or an existing motion planner. It works with `sampleShapeMotion`, `timeOfImpact` and both scene and indexed `shapeCast`. This example sweeps a 10 cm circle once around a unit circle. Its start and end positions coincide.

```ts
import { timeOfImpact, type MotionProfile } from '@danielsimonjr/physjs';

const w = 2 * Math.PI;
const loop: MotionProfile = {
  maxSpeed: w,
  maxAcceleration: w * w,
  sample(t) {
    const a = w * t;
    return {
      offset: [Math.cos(a) - 1, Math.sin(a)],
      derivative: [-w * Math.sin(a), w * Math.cos(a)],
    };
  },
};
const shape = { type: 'circle', radius: 0.1 } as const;
const hit = timeOfImpact(
  { shape, position: [1, 0], trajectory: { linear: loop } },
  { shape, position: [-1, 0] }
);
// The first contact fraction is (π − 2 asin(0.1)) / (2π).
```

Each profile adds its offset to the constant-rate path at time fraction t. The linear profile adds to t times `displacement` in world metres at the pivot. The angular profile adds to t times `angularDisplacement` in radians before applying the rotation about the pivot. The 2D angular vector contains one angle. In 3D, supply a world rotation vector and its derivative. The solver converts that derivative to world angular velocity, including changes in axis. Omit a profile to keep that channel at constant rate. For a scene cast whose entire pivot motion comes from the profile, pass a zero displacement. Use either trajectories, Hermite tangents or endpoint interpolation for a given shape.

**The caller supplies the bounds.** The offset must start at zero. Both derivatives are with respect to the fraction over the full step. For a physical time interval T, multiply time derivatives and their bounds by T and T² respectively. Bound the Euclidean norms of the profile's first and second derivatives over the entire interval. A loose bound can exhaust the iteration budget. An underestimate can cause a missed contact. PhysJS checks finite values and necessary speed and acceleration inequalities at evaluated samples. No finite set of callback evaluations can verify the bounds everywhere. For piecewise linear offsets with velocity changes, supply [waypoints](#waypoints-and-changes-of-velocity). Callbacks must be deterministic and side-effect free. They may run more than once, out of order, and at both endpoints even on a shortened search. Use runtime callbacks after loading a JSON or YAML scenario. They are not serialized.

The scene broadphase encloses the complete bounded path. Impact search uses conservative advancement with the acceleration bounds. Reported pivot travel uses numerical quadrature on the interval up to impact. Very rapid speed modulation can alias that estimate. The integral does not determine the impact fraction.

[Tests](../../functions/tests/prescribed-motion.test.ts) check moving half-spaces, offset pivots, a loop returning to its start, cache integrity and [120 independently sampled Rapier 0.21.0 cases](../../functions/tests/fixtures/rapier-prescribed.csv). A box translates along a sinusoid while its orientation oscillates. In half the cases the second shape also moves. Both dimensions agreed on every hit and miss. The maximum fraction difference was 3.37 × 10⁻⁸ or less for the 40 planar hits and 1.60 × 10⁻⁸ or less for the 38 spatial hits. The reference sampled `intersectsShape` at 4,097 fractions and bisected each first positive interval 32 times. Very brief overlaps between the grid points could escape that reference.

### Waypoints and changes of velocity

Use `trajectory.linearWaypoints` or `trajectory.angularWaypoints` to prescribe a piecewise linear offset. For example, a circle can move away from a target, pause, reverse to touch it and return. The first contact in this example occurs at fraction 0.85 after 5 m of pivot travel.

```ts
import { timeOfImpact, type MotionWaypoint } from '@danielsimonjr/physjs';

const shape = { type: 'circle', radius: 0.1 } as const;
const linearWaypoints: MotionWaypoint[] = [
  { fraction: 0.2, offset: [-2, 0] },
  { fraction: 0.7, offset: [-2, 0] },
  { fraction: 0.85, offset: [1, 0] },
  { fraction: 1, offset: [-2, 0] },
];
const hit = timeOfImpact({ shape, trajectory: { linearWaypoints } }, {
  shape, position: [1.2, 0],
});
```

- Start at zero offset implicitly. Fractions increase strictly and end at one. Add the interpolated offset to the constant-rate displacement or rotation vector. If the base displacement is nonzero, two equal offsets preserve the base velocity.
- Supply one angle in 2D or a world rotation vector in 3D. Interpolation takes place in rotation-vector coordinates. The orientation includes the initial rotation. Full turns and angular rate jumps are allowed. Jumping between disconnected poses is unsupported.
- Translation and rotation can change velocity at different times. One channel can use a smooth bounded callback while the other uses waypoints. Each channel accepts only one representation. Plain waypoint data can be read from JSON or YAML and passed as query options.
- The sweep considers each velocity change of both participants and derives bounds on every smooth interval. The broadphase uses bounds for the full motion. A live or indexed cast reports pivot travel by summing the travelled lengths of the straight segments. An offset centre may travel farther around the pivot. When sliding, an initial tangent touch is reconsidered at each velocity change.

[Tests](../../functions/tests/waypoint-motion.test.ts) compare [144 external Rapier measurements](../../functions/tests/fixtures/rapier-waypoints.csv). The box changes velocity at five interior pivot times and four rotation times. In half the cases a ball follows its own schedule. The same 4,097-sample intersection search and 32 bisections as above gave 35 planar hits and 37 spatial hits, including one initial overlap in each dimension. All hit and miss decisions agreed. Maximum differences in fraction were below 3.71 × 10⁻⁸ in 2D and 4.14 × 10⁻⁸ in 3D. Separate analytical tests exercise contact only at a reversal, an angular impulse lasting 10⁻⁵ of the sweep, independent channel timing and a rotating half-space.

### Endpoint rotations and sweep tolerances

Use `endRotation` on either `ShapeMotion` to supply an absolute final orientation. Live and indexed `shapeCast` calls accept the same option for the moving shape. `sampleShapeMotion(motion, fraction)` returns the world `position` and `rotation` anywhere in [0, 1], including the effect of a moving pivot.

```ts
import { sampleShapeMotion, timeOfImpact } from '@danielsimonjr/physjs';

const blade = {
  shape: { type: 'capsule2d', radius: 0.15, halfHeight: 1.2 },
  endRotation: [-Math.PI / 2],
} as const;
const ball = { shape: { type: 'circle', radius: 0.2 }, position: [1, 0] } as const;
const hit = timeOfImpact(blade, ball, { linearSlop: 0.005 })!;
console.log(hit.fraction); // approximately 0.731225
console.log(sampleShapeMotion(blade, hit.fraction).rotation); // approximately [-1.21856]
```

Each moving shape can use one rotation method.

- `angularDisplacement` supplies constant angular speed. Use this for full turns and for a directed planar half-turn.
- `endRotation` linearly interpolates the two unit orientations and normalizes the result. This produces a varying angular speed. The planar representation blends (cos θ, sin θ). Opposite orientations make the midpoint undefined, so endpoints within about 2 × 10⁻¹⁰ radians of a planar half-turn throw. Very close to that boundary, divide the path into shorter arcs to avoid losing time resolution. Spatial motion blends unit quaternions, choosing the endpoint sign closest to the start. At an exact half-turn the supplied quaternion sign chooses the direction.

The sweep bounds speed and acceleration over each candidate interval. A supporting plane can move with either rotating body, allowing a long flat face to pass a close obstacle without being limited to the speed of its far end. The iteration limit still applies. A sampled planar orientation represents the angle modulo a full turn.

For the Box tolerance convention pass `linearSlop: 0.005`, in metres. A positive value `s` sets a target **core** gap of `max(s, rA + rB − s)`, where the radii are the amounts swept around the two cores. Two sharp boxes stop 5 mm apart at the standard value. Two ordinary balls can overlap by 5 mm. The returned witnesses describe the actual surfaces. Leave the option out for geometric contact. `linearSlop` is exclusive with `targetDistance` on pair queries and `skin` on scene casts.

- `timeOfImpact` accepts an initial gap within `s / 4` of the target. It searches for the target itself and also accepts a final gap within that band if the exact crossing lies beyond the interval.
- Translating scene casts with `linearSlop` accept gaps below the target plus `s / 4` during advancement. They exclude a new hit exactly at fraction one. Add `canEncroach: true` to allow a mover that starts inside this band to travel up to one additional slop into the obstacle. This requires an initial core distance greater than `2s`. Tangent or departing travel then misses. Rotating scene casts accept the initial tolerance and use the ordinary closed interval. `canEncroach` requires a translational cast.
- A zero-time PhysJS scene hit keeps its normal and both surface witnesses. The native cast can report a zero normal and the witness midpoint. Use `initialOverlap` to check actual initial penetration.

### Reusing a simplex

When tracking the same pair through many poses, create one `SimplexCache` per ordered pair. Pass it to either query. The sweep also reuses the simplex as it advances along the motion.

```ts
import { createSimplexCache, shapeDistance, timeOfImpact } from '@danielsimonjr/physjs';

const cache = createSimplexCache();
const wall = { shape: { type: 'rectangle', halfExtents: [0.5, 2] } } as const;
const ball = { shape: { type: 'circle', radius: 0.25 }, position: [2, 0] } as const;
shapeDistance(wall, ball, { cache });
const next = { ...ball, position: [1.75, 0.2], displacement: [-2, 0] };
console.log(shapeDistance(wall, next, { cache }).distance); // 1 m
console.log(cache.count, cache.stats.warmStarts); // 2 support pairs, 1 verified reuse
console.log(timeOfImpact(wall, next, { cache })?.fraction); // 0.5
console.log(cache.stats.evaluations); // 2 distance evaluations
cache.clear();
```

Each evaluation places the saved core features at the current poses and recomputes the closest points. In 2D, the solver projects onto the previous Minkowski vertex or edge and checks the two supporting planes against all vertices. In 3D it solves for the closest point in the saved GJK simplex. A new support pair must bound the gap to within numerical tolerance. A changed feature, invalid projection or overlapping cores trigger the ordinary search. Equally close features can give different valid witnesses. Omitting `cache` keeps the original query path.

- The cache compares the complete ordered geometry by value, including vertex order. In-place edits and changes of shape or dimension automatically discard stale data. Equal copies, new poses and `useRadii` changes can reuse the simplex. The shape checks and the planar support check take time proportional to vertex count. Frequent changes of feature or smooth support points can make caching slower.
- `count` reports the support pairs in the last separating core simplex of the completed call, up to two in 2D or three in 3D. A sweep can keep a separating sample from before its final touch. If there was no such sample, `count` is zero. Half-spaces, point pairs and analytic 3D point and segment combinations do not need a simplex.
- `stats` is an immutable snapshot of the last completed query, including a miss. `evaluations` counts distance samples. `warmStarts` counts accepted projections and `fallbacks` counts rejected projections. `iterations` counts projection attempts plus ordinary planar edge visits or GJK loop passes. It excludes supporting vertex scans and EPA. `geometryChanged` flags a change from the previous ordered geometry.
- A thrown query preserves the prior cache. `clear()` resets the geometry, simplex and statistics. The cache belongs to the caller and only affects these direct pair queries. It is absent from world snapshots. Create a new one after serialization or in another worker.

## Reusing simplices across a scene

For repeated contact detection, `createContactSimplexCache()` manages one hint per eligible collider pair. A hint stores indices into the two local convex cores. Each query places these vertices at their current poses and verifies the resulting distance against the support planes. The search still computes fresh contact points and runs the usual surface filters.

```ts
import {
  addBody, addCollider, createContactSimplexCache, createWorld, findContacts,
  getContactSimplexStats, setContactSimplexCaching, setPosition, step,
} from '@danielsimonjr/physjs';

const world = createWorld({
  dims: 2, gravity: [0, 0], solver: { cacheContactSimplices: true },
});
const wall = addBody(world, { type: 'static' });
addCollider(world, wall, { density: 1, shape: { type: 'rectangle', halfExtents: [0.9, 0.65] } });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4] });
addCollider(world, ball, { density: 1, shape: { type: 'circle', radius: 0.22 } });

const simplexCache = createContactSimplexCache();
findContacts(world, { simplexCache });
setPosition(world, ball, [1.1, -0.39]);
findContacts(world, { simplexCache });
console.log(simplexCache.stats.warmStarts); // 1
step(world, 0.001);
console.log(getContactSimplexStats(world).warmStarts); // 0 on the first solver pass
setContactSimplexCaching(world, false);
simplexCache.clear();
```

The two caches have independent lifetimes.

- `findContacts(world, { simplexCache })` updates that caller-owned cache on success. It checks shape identities at the next pass, so restored or replaced stores start cold. It stays outside snapshots. Omit the option for a fresh search.
- Simulation steps start with caching off. Enable `solver.cacheContactSimplices` in a world or JSON/YAML scenario, or call `setContactSimplexCaching(world, true)`. Check the flag with `isContactSimplexCachingEnabled(world)`. The indices and counters participate in snapshots and replay. Disabling removes them. Live edits that invalidate impulses, such as replacing geometry, disabling a collider or editing its contact skin, also evict affected solver hints.
- The cache retains only useful pairs from the last broadphase pass, including separating candidates. Each entry holds at most two index pairs in 2D or three in 3D. A changed pose can reuse an entry if its support test succeeds. Filters and broadphase selection still run each time.

Read `simplexCache.stats` or `getContactSimplexStats(world)` for the last call or outer step. `entries` is the current stored count. `evaluations` counts eligible distance evaluations, including cold rechecks at contact thresholds and multi-point patches. `warmStarts` counts hints that provided the final answer and `fallbacks` counts attempts that required a new search. `iterations` counts planar edges, GJK loop passes and verification attempts. It excludes vertex scans, EPA and contact clipping.

### Scope and precision

- Scene caching supports finite vertex cores including rounded polygons, boxes, triangle faces and convex hulls. Half-spaces, point pairs, analytical 3D segment combinations and smooth cone or cylinder cores bypass it. The solver checks only the outer discrete pass. Private island refreshes, [continuous sweeps](MOTION.md#reusing-a-search-during-a-continuous-step) and direct pair queries keep their own paths.
- A failed support check or core overlap runs the ordinary search. Close to a touching or speculative threshold the solver repeats the ordinary search to preserve the contact decision. It also rechecks multi-point patches and drops their hints because a small normal difference can reorder equally deep points. For a unique closest pair the result can differ by floating-point roundoff. Use the same setting when comparing replay checksums.
- [Contact recycling](PARALLEL.md#profiling-and-contact-recycling) takes precedence. A recycled manifold carries its previous indices forward without counting a search. Impulse warm starting is independent. The extra indexing work can outweigh the benefit for rapidly changing features, simple shapes or mostly penetrating cores.

### Native scene measurements

The [Box captures](../../functions/tests/fixtures/box-contact-simplices.csv) and [tests](../../functions/tests/contact-simplices.test.ts) track a ball of radius 0.22 m across two box faces, the intervening rim, separation and re-entry. Half extents are 0.9, 0.65 and, in 3D, 0.75 m. The native probes set zero gravity, disable manifold recycling, reset pose and velocity before each 1 ms step and read `Body_GetContactData`. PhysJS samples the same poses with a margin of 0.08 m so the four separated samples remain candidates. Across 24 poses per engine, all touch decisions agree. Gaps and reported normal components agree within 0.5 μm and 5 × 10⁻⁷, respectively.

| Reference | Touches | Native distance iterations, cold → warm | PhysJS scene iterations, cold → warm | Accepted hints |
| --- | ---: | ---: | ---: | ---: |
| Box2D 3.2.0 | 20 | 66 → 27 | 96 → 31 | 22 |
| Box3D 0.1.0 | 20 | 42 → 4 | 66 → 40 | 18 |

The native iteration counts come from separate calls to `b2ComputeShapeDistance` and `b3ShapeDistance` on each pose, with a fresh or persistent simplex cache. Both use the box vertices and point core, then subtract the ball radius from the measured distance. Native world contacts can use specialized routines. Compare counts within each implementation since the algorithms count different work.

After building, run [`node examples/benchmark-contact-simplices.mjs`](../../examples/benchmark-contact-simplices.mjs) with Node 24.22.3 or newer. The script alternates cached and uncached tree queries for 48 moving pairs. One local run recorded median thread CPU times of 11.94 → 4.01 ms for 32-sided polygons and circles, 7.81 → 4.93 ms for boxes and spheres, and 26.86 → 7.98 ms for boxes and rotated rounded boxes. The medians use 61 scans after 20 warmups per mode, excluding pose updates. Hardware, motion and runtime affect these timings.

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

### Native endpoint sweep measurements

The [recorded numbers](../../functions/tests/fixtures/box-rotation.json) and [comparison tests](../../functions/tests/endpoint-sweep.test.ts) cover seven transforms, nine time-of-impact probes and eight linear casts per engine. With a translating pivot, `b2GetSweepTransform` and `b3GetSweepTransform` agree with sampled positions within 0.4 μm and rotation components within 3 × 10⁻⁷, accounting for quaternion sign. The spatial probe rotates about a tilted axis with a sign-reversed endpoint quaternion.

| Rotating capsule with 5 mm linear slop | PhysJS | Native |
| --- | ---: | ---: |
| Planar, Box2D 3.2.0 | 0.731225 | 0.731242 |
| Spatial, Box3D 0.1.0 | 0.765601 | 0.765299 |

For the capsule in the example, the first target angle is `acos(0.345)`. Inverting normalized interpolation gives the fraction `sin(a) / (sin(a) + sin(b − a))`, with `a` the target angle and `b` the final angle magnitude. Halve both angles for quaternions. The tests check this solution within 10⁻⁸. In three rotating cases per dimension including a moving pivot and translating target, the largest fraction difference from native time of impact is below 0.00072. The native root search stops within its tolerance band. PhysJS advances more closely to the requested gap. The algorithms can also differ on a path that hits and separates within the interval.

Both engines agreed on all hit and miss decisions in the trace. The native linear cast fractions agree within 5 × 10⁻⁸, including a 5 mm advance from an overlapping pose, tangential and departing motion, and a target at fraction one. The [recording guide](DIAGNOSTICS.md#deferred-impacts) covers the separate test of a rotating bullet after velocity integration.

### Moving pairs and simplex reuse

The [native trace](../../functions/tests/fixtures/box-simplex.json) and [comparison tests](../../functions/tests/simplex-cache.test.ts) use 16 poses in each dimension. The table sums distance iterations with a fresh cache per query and then with one persistent cache. The units differ between implementations. Box counts GJK iterations. PhysJS counts the work described above. The final column counts PhysJS iterations across the 16 sweeps, first with a fresh cache per sweep and then with one persistent cache. Both sweep runs reuse simplices between samples.

| Native reference | Native distance | PhysJS distance | PhysJS time of impact |
| --- | ---: | ---: | ---: |
| Box2D 3.2.0 | 52 → 20 | 128 → 31 | 176 → 103 |
| Box3D 0.1.0 | 62 → 7 | 60 → 22 | 95 → 66 |

Each dimension had 14 verified distance warm starts and one fallback at the abrupt motion in pose 12. Distances and witness coordinates agreed with the native output within 0.6 μm, and normal components within 6 × 10⁻⁷. The sweeps matched all 24 hits and eight misses. Adding `0.005 / 2.5` to the PhysJS hit fractions to account for the native penetration target gave an absolute fraction error below 1.2 × 10⁻⁷. The native time-of-impact calls have no caller-supplied cache.

To reproduce the native inputs, use centred box cores with half-extents (0.9, 0.65, 0.75) and (0.35, 0.45, 0.28) m and radii 0.10 and 0.06 m. Omit z in 2D. Order the planar vertices counterclockwise from the lower left. In 3D use the low three bits of vertex index 0–7 for the signs of x, y and z, taking a set bit as positive. Keep A at identity. For index `i = 0…15`, place B at `(2.7 − 0.008i, 0.018i − 0.16, 0.14 − 0.003i)`, adding 1.8 m to y from index 12. Rotate B by `0.38 + 0.007i` rad around the planar origin of B or the spatial axis (1, 2, 3)/√14 through B. Construct rotations with single-precision sine and cosine, using the half-angle for quaternions. Call the distance functions above with radii enabled, once with a zeroed cache and again with a cache zeroed only before pose zero. For each time-of-impact call hold both orientations fixed, translate B by −2.5 m along x and set the maximum fraction to one.

After `bun run build`, run [`bun examples/benchmark-simplex.mjs`](../../examples/benchmark-simplex.mjs) for timings on the first 12 poses. A local Bun 1.4.2 run measured median milliseconds per 1,000 calls over seven alternating batches. Uncached and cached distance times were 44 and 29 ms in 2D, 134 and 37 ms in 3D. Sweep times were 66 and 28 ms in 2D, 424 and 107 ms in 3D. Timing depends on the runtime, hardware and motion.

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
