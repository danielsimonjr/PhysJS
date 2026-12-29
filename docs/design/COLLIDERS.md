# Colliders, sensors and terrain

Every collider has a shape and positive density. The optional `offset` and `rotation` are relative to the body. Use metres for offsets, a one-element array of radians in a planar world and a unit quaternion in wxyz order in 3D. Bounds, contacts, queries and ray hits use the same composed transform. The origin of each solid shape must coincide with its own centroid.

## Interaction controls

| Descriptor | Runtime setter | Default | Effect |
| --- | --- | --- | --- |
| `enabled` | `setColliderEnabled` | true | Disabled shapes leave the broadphase and scene queries. They retain their mass. |
| `sensor` | `setSensor` | false | A sensor pair emits overlap events and applies no impulses. |
| `collisionGroups` | `setCollisionGroups` | all bits | Reject a pair before narrowphase detection. |
| `solverGroups` | `setSolverGroups` | all bits | Keep detected contacts and events but skip impulses for rejected pairs. |
| `contributesMass` | Set at creation | true for solids | Set to false to attach geometry without changing mass or inertia. |

Use `setColliderMaterial` to edit friction, restitution, rolling friction or spinning friction without recreating the handle. `setDensity` recomputes the mass contribution of one solid and rejects changes that disturb the compound balance.

Pass each setter the world, collider handle and new value. Both group fields take `{ membership, filter }` with unsigned 32-bit integer masks. Each side's membership must share a bit with the other side's filter. For example, two layers with memberships 1 and 2 and filters 2 and 1 interact only across layers. A filter of zero rejects every pair.

`findContacts` reports detected manifolds, including sensors and pairs excluded from solving. Pairs on the same body and pairs suppressed by a joint remain excluded. With a sensor present, even two non-dynamic bodies can generate an overlap. During each step the engine compares actual contacts with the last set of touching pairs. Read `sensorBegin` and `sensorEnd` through `drainEvents`. Each event names both collider and body handles. If the kind of a pair changes, the old kind ends before the new one begins. Removal, disabling and separation produce an end event at the next step. Sensor events use discrete overlap checks, so a fast object can cross an entire trigger between samples.

## Compound rigid bodies

`addColliders(world, body, descriptors)` attaches a whole set and returns handles in input order. `removeColliders(world, handles)` checks all affected bodies before removing any part. A dynamic body uses the combined mass, centre of mass and principal moments of its contributing solids. Volumes add, including overlapping regions. Sensors have mass unless explicitly excluded. For a body with explicit inertia, set `contributesMass: false` on every fixture to keep those values. Removing the last mass-bearing solid restores infinite mass and inertia, the engine defaults.

The solver stores the centre of mass at the body origin, with axes along principal moments. To author solids in another frame, `principalCompound` computes the translation and principal rotation with MathTS. The returned pose preserves the authored geometry if supplied to the new body. Repeated moments can admit multiple equivalent orientations. The planar version only recentres the parts.

```ts
import { addBody, addColliders, createWorld, principalCompound } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
const shape = { type: 'sphere', radius: 0.1 } as const;
const { position, rotation, colliders } = principalCompound(world, [
  { shape, density: 1000, offset: [0, 0, 0] },
  { shape, density: 2000, offset: [1, 2, 0] },
]);
const body = addBody(world, { type: 'dynamic', position, rotation });
const handles = addColliders(world, body, colliders);
```

When attaching directly, the mass-weighted offsets must sum to zero and the combined off-diagonal inertia terms must vanish within relative tolerance 1e-12. Invalid edits throw before changing the world. Static and kinematic bodies do not require this balance.

## Surface geometry

Two-sided, zero-thickness `segment2d` and `triangle` shapes support contacts and raycasts. They have no mass. Use the following helpers to produce an array for `addColliders` or for a JSON or YAML asset's `colliders` field.

- `chain2d(vertices, { closed: true })` builds a closed planar outline. For an open chain omit `closed`. Each vertex has two components. Supply the first point only once for closed outlines.
- `triangleMesh(vertices, indices)` builds a face per flat triple of zero-based indices. Each vertex has three components. Degenerate faces are rejected.
- `heightfield(heights, { origin, spacing })` builds two triangles per grid cell on a rectangular grid. Heights are metres above the origin along +Y. Columns run along +X and rows along +Z. The default origin is [0, 0, 0] and default spacing is [1, 1].

```ts
import { addBody, addColliders, createWorld, heightfield } from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
const faces = heightfield([[0, 0, 1], [0, 0, 1]], {
  origin: [-2, 0, -1],
  spacing: [2, 2],
  friction: 0.6,
});
addColliders(world, ground, faces);
```

Each face or segment has a separate handle and runs through the normal sweep-and-prune broadphase. Adjacent pieces can return multiple hits at seams. There is no shared-edge manifold welding, mesh BVH or backface culling. Ray tests ignore rays parallel to the surface. Use small enough timesteps for thin geometry.

## Convex solids

A `convexPolyhedron` takes at least four noncoplanar local vertices. MathTS computes the hull and volume moments. Supply vertices centred at the mass centroid. A dynamic body must use its principal frame. Use `principalCompound` to reorient a set of mass-bearing parts.

A `cylinder` or `cone` takes `radius` and `halfHeight`. Both extend along local +Y. For half-height h the cylinder extends from −h to +h. The cone's base is at −h/2 and the tip is at 3h/2. This puts its mass centroid at the origin. The engine uses analytic support and ray functions, with a sampled rim for finite cap contact patches. MathTS integrates the inertia of each unit solid on first use. Subsequent shapes scale the cached second moments. Use `frustumHull(bottomRadius, topRadius, height, sides)` for a polygonal frustum.

The [query index](QUERY_INDEX.md) accelerates repeated casts and overlap checks against a fixed scene capture, including terrain.
