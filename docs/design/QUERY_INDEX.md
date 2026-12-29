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

Call `raycast`, `raycastAll`, `queryAabb`, `pointQuery`, `projectPoint`, `overlap` and `shapeCast` with the same arguments as the corresponding free function, omitting the world. The tree rejects branches using ray slabs, overlapping bounds or the swept shape's bounding box. Point projection visits nearer branches first and prunes any box farther away than the best projection. Surviving leaves use the standard query filters and exact shape tests. As with the direct API, `queryAabb` tests bounds only.

Predicates receive frozen copies of collider records and may run on fewer candidates or in a different order. Use pure predicates independent of call order. Results use the same handle-based tie breaking as direct queries.

Building a new capture costs a copy of the stores and a full tree rebuild. With many distinct queries over a stable scene, spatial pruning can avoid most per-collider tests. If most bounds overlap, queries may still visit every leaf. Prefer direct queries for frequent world changes with only a few lookups between them. This index is separate from the simulation broadphase.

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
