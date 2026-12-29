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
