[PhysJS Reference](../../index.md) / [Collision](index.md) / DynamicTree

# DynamicTree

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/dynamic-tree.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/dynamic-tree.ts#L30)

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
<a id="member-rebuild"></a>
- `rebuild(): void` — Rebuild the hierarchy from exact bounds and reset excess padding.
<a id="member-stats"></a>
- `stats(): { height: number; nodes: number; areaRatio: number; maxBalance: number; }` — *Unverified: no doc comment*

## See Also

[`aabbOverlap`](aabbOverlap.md) · [`createDynamicTree`](createDynamicTree.md) · [`TreeHit`](TreeHit.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`CastOptions`](CastOptions.md) · [`castRayOnShape`](castRayOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/dynamic-tree.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/dynamic-tree.ts#L30)

<!-- END GENERATED -->
