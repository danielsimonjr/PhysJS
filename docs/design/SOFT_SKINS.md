# Deformable skins

A skin is an indexed segment mesh in 2D or triangle mesh in 3D driven by a [soft body](SOFT_BODIES.md). A coarse lattice can drive many detailed surfaces. Skin vertices add no particles or mass. Pick a point on the deformed surface to read its velocity or transfer a force or impulse back to the simulation.

Build the package with `bun run build`, then run `bun examples/soft-skin.ts`. The example binds a 1,106-vertex sphere to eight particles, steps the world, picks a surface point and applies an impulse. Supply a new file path, such as `bun examples/soft-skin.ts /tmp/sphere.obj`, to export the next deformed pose as a Wavefront OBJ with vertex normals. The example refuses to overwrite an existing file.

## Bind once and refresh after motion

```ts
import {
  addSoftBody,
  applySoftSkinImpulse,
  bindSoftSkin,
  createWorld,
  raycastSoftSkin,
  softGrid,
  stepSoftBodies,
  updateSoftSkin,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, gravity: [0, -10] });
const cage = addSoftBody(world, {
  ...softGrid([0, 0], [0.5, 0.5], [2, 2]),
  pinned: [1, 3],
  particleRadius: 0,
});
const skin = bindSoftSkin(cage, {
  vertices: [0.35, 0, 0, 0.35, -0.35, 0, 0, -0.35],
  indices: [0, 1, 1, 2, 2, 3, 3, 0],
});
const hit = raycastSoftSkin(skin, [0.1, -1], [0, 1]);
if (hit) applySoftSkinImpulse(hit, [0, 0.1]);
stepSoftBodies(world, [cage], 1 / 120);
const buffers = updateSoftSkin(skin);
```

Supply flat arrays or typed arrays. Indices reference skin vertices and are zero-based. Choose one binding method.

| Method | Host and behavior |
| --- | --- |
| `bindSoftSkin(body, { vertices, indices })` | Embed world-space rest vertices in the active triangles or tetrahedra. The default mode is `'cells'`. |
| `bindSoftSkin(body, { mode: 'direct', particles, indices })` | Provide the host particle ID for each skin vertex. IDs can be reordered or repeated across seams. |
| `bindSoftSkin(body, { mode: 'nearest', vertices, indices, tolerance })` | Match the nearest rest particle within the specified distance in metres. The default tolerance is 0.000001 m. Lower particle indices win ties. |
| `refineSoftSurface(body, n)` | Subdivide each current boundary interval into `n` intervals or each surface triangle into `n²` triangles. Neighboring elements share seam vertices. Defaults to `n = 1`. |

The filled modes check complete host coverage, including elements spanning multiple cells. For a body without cells, direct or nearest elements must correspond to live segments or triangles. Refinement also works on 2D ropes and 3D cloth. A 3D wire needs a separately authored surface.

An axis-aligned bounding-box tree narrows the rest-space search for cell binding. Simplex coordinates are computed in double precision. An exterior `Float32Array` vertex just beyond the boundary gets a second containment check with the coordinate rounding interval propagated through the cell basis. Exterior geometry beyond that tolerance is rejected. Use a well-scaled rest mesh and avoid sliver cells.

## Rendering and topology

`updateSoftSkin` returns packed `Float32Array` values for `positions`, `velocities` and `normals`, with two or three components per vertex. The positions and velocities are in world space. In 2D the oriented normal is to the right of a segment. In 3D triangle winding sets the normal direction. Vertex normals average adjacent normals weighted by length or area. Collapsed contributions vanish.

Treat returned buffers as read-only views. Repeated updates reuse their storage. Copy with `.slice()` before retaining a frame, editing it or transferring it to another thread. Bind `indices` as an unsigned 32-bit index buffer. Refresh the index binding and draw count on a change in `topologyVersion`. The original element number for draw primitive `i` is `elementIds[i]`. Dropped vertices keep their slot with zero data and `activeVertices[i] === 0`.

A cut through a coarse cell can cross the middle of a skin primitive without touching any of its vertices. During binding the solver clips the entire segment or triangle to the host simplices in its parameter domain. A primitive is hidden when any positive-measure patch loses its last supporting cell. A patch on a shared material face survives as long as either cell remains. A refined surface follows its source face. This conservative rule can leave a hole larger than the cut. Call `refineSoftSurface` again to include newly exposed cell faces. The cut operation does not split detailed mesh primitives, create caps, or generate UVs.

## Queries and loads

Queries use current double-precision particle positions even before a buffer refresh. Both skip collapsed elements and return `undefined` when no element qualifies.

- `raycastSoftSkin(skin, origin, direction, maxDistance)` normalizes the direction and returns the closest surface crossing within the given distance in metres. The default limit is infinity. Both sides can be picked. The normal opposes the ray and a ray starting inside can find the exit. Coplanar rays are skipped.
- `projectSoftSkin(skin, point)` returns the nearest boundary point, unsigned distance, oriented element normal and `inside`. Interior classification uses the winding angle in 2D or summed solid angles in 3D. Open surfaces report false. Use consistently wound, welded closed surfaces for meaningful containment.
- `softSkinVertex(skin, i)` and `sampleSoftSkin(skin, element, barycentric)` select a vertex or a material point by original element number and nonnegative weights summing to one.

Every selection includes `point`, `velocity`, element coordinates, and the contributing host `particles` and `weights`. Its numeric point and velocity capture the query instant. Reuse the element and barycentric coordinates to sample that material point later. After any topology change, select again before applying loads.

`applySoftSkinForce(selection, force)` adds a force for the next step. `applySoftSkinImpulse(selection, impulse)` changes velocities immediately. Both return the portions of the input carried by `mobile` and `pinned` particles. Supports absorb the pinned share. Let the combined interpolation weights be `wᵢ`. A point has position `x = Σ wᵢ xᵢ` and velocity `v = Σ wᵢ vᵢ`. Assigning `wᵢ F` to each host preserves the total force, moment `x × F` and power `F · v`, counting supports. The same map preserves linear and angular impulse. This remains true for unequal particle masses.

**Limits.** Picking and projection scan the surviving surface, so each query costs linear time in mesh size. The skin is a piecewise linear surface interpolating its embedded vertices. Refine large faces that cross cell boundaries to capture changes of slope. Queries do not register a mesh collider with the world. For automatic rigid response, choose the embedded mesh or underlying lattice boundary as described below. World queries see the particle colliders when enabled. Recreate the binding from the authored arrays and the corresponding soft body when reconstructing a scene.

## Collision with rigid bodies

Choose one skin per soft body for rigid contact. Other stepped bodies retain their lattice boundaries. The [YAML example](../../examples/skin-impact.yaml) names a membrane inside a tetrahedron and a refined exterior. The [runner](../../examples/skin-impact.mjs) selects the membrane, checkpoints the falling ball and resumes with the WebAssembly stepper.

```ts
const membrane = scene.softSkins.get('membrane')!;
const report = stepSoftBodies(scene.world, [...scene.softBodies.values()], 1 / 240, {
  surfaceContacts: { skins: [membrane], friction: 0 },
});
for (const hit of report.surfaceContacts ?? []) {
  console.log(hit.skin, hit.face, hit.barycentric, hit.nodes, hit.weights, hit.impulse);
}
```

Pass the same choice each step. To bind multiple meshes to selected portions of a lattice, use [soft-body clusters](SOFT_CLUSTERS.md). Use an original binding returned by `bindSoftSkin`, `refineSoftSurface` or the scenario loader for a stepped body in the current world. Treat the binding as immutable. With positive particle radius both particle and mesh contacts remain active. Set it to zero to use only the selected mesh. All particle supports of the element must allow the collision. Pin targets and loads affect predictions in the same step. The [surface solver](SOFT_BODIES.md#surface-contacts) uses double precision for motion and contact, independently of the graphics buffers.

For a skin hit, `skin` indexes the supplied list and `face` is the original element ID. `barycentric` gives the contact coordinates on that segment or triangle. Each vertex can depend on several particles, often with common supports. The solver sums contributions to each host particle **before** squaring the weights in the inverse mass. The unique particle indices and resulting coefficients appear in `nodes` and `weights`. A particle receives the negative of its weight times the reported impulse on the rigid body. Pinned shares are support reactions. If a skin loses support after a tear, the next step skips the affected elements. Selecting an entirely torn skin leaves no active mesh for that body.

Set `surfaceContacts.deformable` to `true` to enable [contact between deformable surfaces](SOFT_BODIES.md#deformable-pairs-and-self-contact) with the selected skins. Also enable `body.selfContacts` for self contact across nonadjacent host regions. The predictive solver can miss changes of direction caused by other constraints later in a step. Use smaller steps for strongly deforming or rapidly spinning geometry.

## Pinned impact comparison

The [impact tests](../../functions/tests/soft-skin-contact.test.ts) use the example and a planar counterpart. With Rapier JS 0.21.0 use a single `SoftBodyDesc` cell with all particles pinned, zero particle radius, the given mesh via `setSkin`, and `setSkinCollision(true)`. The 2D triangle has vertices (−2, −1), (2, −1), (0, 2). Its skin connects (0.5, 0.25) and (−0.5, 0.25). In either dimension use zero gravity, one solver iteration, 240 Hz, sleeping off and a frictionless ball of radius 0.1 m travelling at −2 m/s on Y from height 1 m. The native ball uses default density and the PhysJS example specifies 1 kg. The pinned supports have no mobility. Compare heights, independently of impulse units.

| Step | Rapier 2D height (m) | Rapier 3D height (m) | PhysJS 2D and 3D height (m) |
| ---: | ---: | ---: | ---: |
| 60 | 0.500000477 | 0.500000477 | 0.500000000 |
| 78 | 0.350000620 | 0.350000620 | 0.350000000 |
| 80 | 0.340350211 | 0.350000054 | 0.350000000 |
| 120 | 0.374055684 | 0.350000054 | 0.350000000 |

PhysJS reaches rest on the pinned skin. Rapier 2D allows penetration followed by rebound at 0.254412 m/s. Reversing element winding yielded the same final height and increasing native solver iterations to four reduced the 2D final height to 0.363558 m. Separate analytical tests release all pins, vary the particle masses, and check the exact impulse and conservation of linear momentum.

## Rapier 0.21.0 measurements

These captures used the 2D and 3D JavaScript distributions in an isolated directory. PhysJS has no reference-engine dependency. Run `cd functions && bun test tests/soft-skin.test.ts` after building to check the captured simplex and hanging-cage data, conservation, subdivision, precision and cut handling.

### Affine deformation and skin collider queries

Use a single unit right simplex at the origin with the remaining particles on the positive coordinate axes. Add one cell in particle order and its outward boundary. For each host vertex `x` the corresponding skin vertex starts at `0.1 + 0.5 x` componentwise. Use the same boundary indices. Set the native descriptor's `setSkin(vertices, indices)`, `setSkinCollision(true)`, `setParticleRadius(0)`, `setParticleMass(1)`, `setCanSleep(false)` and pin all particles. Set each particle position to

```text
X = 2 + 1.5 x + 0.25 y + 0.15 z
Y = 1 + 1.2 y + 0.05 z
Z = 0.5 + 0.8 z
```

Omit Z and set z to zero in 2D. Refresh the native world with one 1/120 s step at zero gravity. PhysJS picks up pose setters immediately. Read `meshVertices(0)` and call `meshCollider(0).castRayAndGetNormal(ray, 10, false)` and `projectPoint(origin, false)` with the ray from (2.41, 0, 0.66) along positive Y. Both engines classified (2.41, 1.3, 0.66) as inside in both dimensions.

| Measurement | Rapier | PhysJS | Absolute difference |
| --- | ---: | ---: | ---: |
| 2D skin entry, m | 1.11999988556 | 1.12 | 1.14e−7 |
| 3D skin entry, m | 1.12999987602 | 1.13 | 1.24e−7 |
| 2D first vertex X, m | 2.17499995232 | 2.17499995232 | 0 |
| 3D first vertex X, m | 2.18999981880 | 2.19000005722 | 2.38e−7 |
| 3D projected Y, m | 1.12560307980 | 1.12560311284 | 3.30e−8 |
| 3D projected Z, m | 0.58965021372 | 0.58964980545 | 4.08e−7 |

With native skin collision disabled and the cage collider retained, the same rays entered the underlying cage at 1 m and 1.00999999046 m. The comparisons above target the detailed skin.

### Hanging cages and a high-resolution sphere

Center a unit square or cube at the origin, use two particles per axis and pin the upper particles [1, 3] or [2, 3, 6, 7]. Use gravity −10 m/s² along Y, 1 kg per particle and 60 steps of 1/120 s. In Rapier set `numSolverIterations` and `numInternalPgsIterations` to 1, `setAdditionalPgsIterations(0)`, `setCanSleep(false)` and `setNoSurfaceCollider()` for the unconstrained surface. Use one PhysJS sweep and `particleRadius: 0`. The diamond and octahedron have vertices on the coordinate axes at ±0.35 m. The largest absolute differences over all Float32 vertex components were 5.96e−8 m in 2D and 8.94e−8 m in 3D.

The sphere in `examples/soft-skin.ts` uses radius 0.425 m, 24 latitude intervals and 48 longitude intervals. Pass its exact typed arrays to native `setSkin`. At step 60, before applying the example impulse, the RMS vertex displacement difference was 5.54e−8 m and the largest Euclidean difference was 1.37e−7 m across 1,106 vertices. Repeating with `setSkinCollision(true)` and zero particle radius gave the same vertex errors. The upward ray from (0.1, −1, 0) traveled 0.58745586872 m in Rapier and 0.58745580283 m in PhysJS, a difference of 6.59e−8 m.
