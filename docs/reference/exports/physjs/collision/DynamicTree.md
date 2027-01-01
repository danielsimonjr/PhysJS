[PhysJS Reference](../../index.md) / [Collision](index.md) / DynamicTree

# DynamicTree

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/dynamic-tree.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/dynamic-tree.ts#L30)

**Usage**

```ts
interface DynamicTree
```

Spatial index for changing bounding boxes.

## Import

```ts
import type { DynamicTree } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface DynamicTree<T extends number = number>
```

## Public Members

<a id="member-size"></a>
- `readonly size: number` — *Unverified: no doc comment*
<a id="member-upsert"></a>
- `upsert(id: T, box: Aabb, membership?: number): boolean` — Add or replace a proxy. Returns true if it entered the tree or was reinserted.
<a id="member-remove"></a>
- `remove(id: T): boolean` — *Unverified: no doc comment*
<a id="member-query"></a>
- `query(box: Aabb, mask?: number): T[]` — Inclusive overlap with exact bounds, in ascending ID order.
<a id="member-cast"></a>
- `cast(box: Aabb, translation: readonly number[], mask?: number): TreeHit<T>[]` — All intersected boxes in fraction order. The translation is the full displacement.
<a id="member-raycast"></a>
- `raycast(origin: readonly number[], translation: readonly number[], mask?: number): TreeHit<T>[]` — *Unverified: no doc comment*
<a id="member-visitray"></a>
- `visitRay(origin: readonly number[], direction: readonly number[], maxDistance: number, visitor: (id: T, entryDistance: number) => number, mask?: number): void` — Nearer-child-first ray traversal supporting finite or infinite maxDistance. `visitor(id, entryDistance)` returns the updated upper-bound distance (`<= 0` stops).
<a id="member-queryray"></a>
- `queryRay(origin: readonly number[], direction: readonly number[], maxDistance: number, mask?: number): T[]` — Intersected leaf IDs in ascending order along a finite or infinite ray.
<a id="member-visitnearest"></a>
- `visitNearest(point: readonly number[], visitor: (id: T, boxDistance: number) => number, mask?: number, tolerance?: number): void` — Nearer-child-first branch-and-bound nearest-point traversal. `visitor(id, boxDistance)` returns the updated upper-bound distance.
<a id="member-rebuild"></a>
- `rebuild(): void` — Rebuild the hierarchy from exact bounds and reset excess padding.
<a id="member-stats"></a>
- `stats(): { height: number; nodes: number; areaRatio: number; maxBalance: number; }` — *Unverified: no doc comment*

## See Also

[`aabbOverlap`](aabbOverlap.md) · [`createDynamicTree`](createDynamicTree.md) · [`TreeHit`](TreeHit.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/dynamic-tree.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/dynamic-tree.ts#L30)

<!-- END GENERATED -->
