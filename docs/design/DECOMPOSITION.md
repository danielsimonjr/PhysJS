# Convex decomposition

A single convex hull fills recesses and bridges openings. Partition the occupied region into convex solids to keep collision geometry around a window, a socket or a tunnel. The functions below return ordinary `ColliderDescriptor[]` in the authored coordinate frame. Each part has a centred shape and an offset in metres. The [window and bracket example](../../examples/decomposition.ts) includes both dimensions.

## Choose the input

| Function | Geometry | Options specific to the input |
| --- | --- | --- |
| `decomposePolygon(vertices, options)` | One simple polygon in 2D | `holes` is an array of disjoint rings strictly inside the outline. |
| `decomposeMesh(vertices, indices, options)` | A closed 3D triangle mesh | Set `resolution` for a sampled approximation. Omit it to follow the original face planes. |
| `convexDecomposition(vertices, indices, options)` | A collection of closed loops or closed triangle surfaces | Set `dims: 2` for segment pairs or `dims: 3` for triangle triples. The 3D form also accepts `resolution`. |

Vertices can be coordinate rows or flat numbers, including packed typed arrays. Indices are flat and zero-based. Density defaults to 1. Material, sensor, group, contact skin and mass contribution settings apply to every part. The normal collider checks run on attachment. Pass the descriptors to `addColliders` or store them in the `colliders` array of a JSON or YAML scenario asset.

```ts
const frame = decomposePolygon(
  [[0, 0], [6, 0], [6, 4], [0, 4]],
  { holes: [[[2, 1], [4, 1], [4, 3], [2, 3]]], friction: 0.4 }
);
const panel = addBody(world, { type: 'static' });
const handles = addColliders(world, panel, frame);
```

In this planar scene a disk of radius 0.25 m at [3, 2] can move 0.75 m to the right before reaching the edge of the opening.

For a dynamic body, use [principalCompound](COLLIDERS.md#compound-rigid-bodies) to put the centre of mass at the body origin and align the principal axes. MathTS computes the mass properties. The exact and sampled partitions give pieces with disjoint interiors, so the body counts each occupied region once. [V-HACD](#fitted-hulls-v-hacd) hulls can overlap, and the body counts an overlap once for each piece that covers it.

```ts
const parts = decomposeMesh(vertices, indices, { density: 7800 });
const { position, rotation, colliders } = principalCompound(world, parts);
const body = addBody(world, { type: 'dynamic', position, rotation });
addColliders(world, body, colliders);
```

The handles identify individual parts. Queries, sensor events and solver contacts can report more than one part at a shared boundary. Group by body for a whole-object result. For editable grid terrain with suppression of hidden faces, use [voxel grids](COLLIDERS.md#editable-voxel-grids).

## Geometric partition

Planar loops may use either winding. A polygon can repeat its first vertex at the end. In the indexed form each vertex must have two incident edges. Edges may occur in any order. Crossing, overlapping or touching loops are rejected. The algorithm sorts edge crossings in each vertical slab and fills alternating intervals. Adjacent trapezoids merge while the combined outline stays convex. The indexed form supports disconnected regions and islands inside holes.

In 3D, give each triangle three distinct, non-collinear corners. Matching positions are welded before checking that exactly two triangles meet at each edge and one connected fan surrounds each vertex. The code reconciles differing triangle windings and rejects intersecting surfaces. Each connected shell toggles occupancy. This allows independent pieces, enclosed voids, and an open passage through a solid.

An already convex input needs one part. For a concave mesh, each split clips a convex cell and the relevant fragments of the boundary along a triangle plane. A cell with no interior boundary uses the solid angle of the oriented shells to decide whether to keep it. The resulting parts include convex hulls for oblique faces and analytic boxes for aligned rectangular regions.

The implementation uses floating-point predicates. It translates and scales the source to unit longest extent and treats distances within 10⁻¹¹ of that scale as coincident. Extremely thin features can be merged or rejected. The geometric path checks that the partition's total area or volume matches the source measure within 10⁻⁷ relative error. It makes no minimum-piece guarantee. Triangle order can affect the split sequence. The default `maxConvexHulls` is 4096. Exceeding this budget or visiting over 65,536 spatial cells throws before attachment.

## Sampled meshes

Use `decomposeMesh(vertices, indices, { resolution: 48 })` when many boundary planes make a geometric split expensive. The longest bounding-box axis gets the requested number of samples, from 1 to 512. Each other axis uses a proportional whole count rounded up. Sampling tests cell centres by parity along X, merges consecutive occupied runs through Y and then merges matching rectangles through Z. The output consists of solid boxes. This is a different algorithm from Rapier's VHACD and exposes its own controls.

Mass, inertia and surfaces in this mode describe the sampled solid. A thin gap can close and a thin wall can disappear. Curved and sloping boundaries acquire steps. Check clearances using `shapeCast` and compare mass at successive resolutions. Increasing resolution can increase the number of boxes. An empty sample or a result over `maxConvexHulls` raises an error.

## Fitted hulls (V-HACD)

Use `decomposeMesh(vertices, indices, { mode: 'vhacd' })` to fit convex hulls to a voxel grid. The code splits the most concave piece at a grid plane until each piece is within `concavity` or the count reaches `maxConvexHulls`. It then merges neighbors whose joint hull stays within `concavity`.

- A closed convex mesh returns one hull with the source corners. Sampling does not apply to it. A mesh counts as convex when its volume is within 10⁻⁶ of the volume of its hull, which allows for the rounding of single-precision vertices. Some curved single-precision meshes still give several pieces.
- On other meshes, voxel steps on an oblique face count as concavity. Increase `resolution` or `concavity` if a mesh gives too many pieces.
- The default resolution is 16. A grid above 262,144 cells throws a `RangeError`. A grid with equal sides reaches this limit at resolution 64. The run time increases with the resolution and the number of pieces.
- `maxConvexHulls` is a budget in this mode. Splitting stops at the budget, so a piece can cover a gap. A voxel grid with more separate components than the budget throws.
- `fillMode: 'flood'` is the default and fills every enclosed cavity. `'raycast'` keeps the cavities of a closed mesh. `'surface'` keeps only the voxels that the triangles touch. Use it for open meshes.
- Hulls can overlap, because a hull can cover a gap that contains another piece. The mass and inertia of a compound count that overlap more than once. Hulls also fill gaps, which adds mass.
- `maxVerticesPerHull` removes corners without an error limit. The smaller hull loses volume and mass. A box with a limit of 4 keeps at most one third of its volume.
- A mesh that is flat along a coordinate axis throws in every mode.

## Internal face filtering

Set `fixInternalEdges: true` in the decomposition options or on each participating rectangle, polygon, box or convex polyhedron. This removes spurious contact normals at a cut inside one compound. The default leaves individual parts independent. The option survives geometry edits between supported shapes, serialization and checkpoints.

The solver compares opposing face planes in the common body frame and checks for a shared interval in 2D or a shared area in 3D. At a contact point on that patch it drops a normal if the adjacent solid extends beyond the point in that direction. Coplanar exterior supports, exposed ledges and corner-only joins stay active. Enabled solid neighbors must agree on collision groups, solver groups and contact skin. A shape cast with `slide: true` respects query exclusions when testing neighboring parts. Ordinary overlap queries and sensors still report individual solids. The filter does not reconstruct the exterior of arbitrary overlapping or curved solids, nor does it resolve a body starting deep inside the compound.

The [native samples](../../functions/tests/fixtures/rapier-compound.json) use Rapier 0.21.0 in both dimensions with `CompoundFlags.FIX_INTERNAL_EDGES` off and on. Each frictionless floor consists of two cuboids of half extents (2, 1) or (2, 1, 2) centred at x = ±2 m, y = −1 m. A ball of radius 0.25 m or a box of half extent 0.25 m starts at (−1.25, 0.25) m with horizontal speed 2 m/s under 10 m/s² downward gravity. After 60 steps at 1/60 s, the filtered native balls and PhysJS reach x = 0.75 m within 0.00001 m with unchanged speed. The native boxes slow to 0.458 m/s in 2D and 0.619 m/s in 3D even with the flag. PhysJS retains 2 m/s for both boxes. The [tests](../../functions/tests/compound-faces.test.ts) check these cases separately, plus oblique cuts, partial coverage, sliding casts, worker dispatch and live geometry changes.

## Measured comparison

The [reference fixture](../../functions/tests/fixtures/rapier-decomposition.json) contains measurements from Rapier 2D and 3D 0.21.0 compatibility builds run separately. The [tests](../../functions/tests/decomposition.test.ts) read these numbers without an engine dependency. The outline is [0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]. The 3D mesh extrudes it from z = 0 to 1 m. The Rapier probes used unit density, `concavity: 0.001` and `maxConvexHulls: 16`.

| Dimension | Rapier resolution | Measured mass in kg | Centroid in m | Downward ray fraction at x = 2 |
| --- | --- | --- | --- | --- |
| 2D | 32 | 4.96228 | [1.11533, 1.08573] | 0.73699 |
| 2D | 64 | 4.97789 | [1.08412, 1.12260] | 0.75000 |
| 3D | 32 | 5.06229 | [1.11982, 1.09534, 0.50361] | 0.73589 |
| 3D | 64 | 5.00935 | [1.09986, 1.09998, 0.50000] | 0.75000 |

PhysJS's geometric partition gives two parts, a mass of 5 kg and a centroid at [1.1, 1.1], with z = 0.5 in 3D. The ray travels 4 m down from y = 4 and hits at fraction 0.75. Across the four comparisons, the six containment decisions agree, the masses differ by less than 1.5% of the analytical mass, the principal moments by less than 3% and the ray fractions by less than 0.016. Independent checks use the analytic planar moment 217/30 kg m² and spatial moments [67/30, 35/6, 217/30] kg m².
