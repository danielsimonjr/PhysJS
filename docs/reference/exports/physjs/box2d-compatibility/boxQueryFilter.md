[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / boxQueryFilter

# boxQueryFilter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-filters.ts:288`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/box-filters.ts#L288)

**Usage**

```ts
boxQueryFilter(filters, query)
```

`boxQueryFilter(filters, query)` builds a PhysJS `QueryFilter` whose `predicate` tests full-width 64-bit Box category and mask intersections (and retained `proxyCategoryBits` when present) without group overrides or custom filter callbacks.

## Import

```ts
import { boxQueryFilter } from '@danielsimonjr/physjs';
```

## Details

- `filters` maps `ColliderHandle` to `BoxShapeFilter` (for example the `shapeFilters` map from `decodeBoxSnapshot` or `replayBoxRecording`). Any collider absent from `filters` falls back to `ordinary(collider)`, which derives `categoryBits` and `maskBits` from `collisionGroups.membership` and `collisionGroups.filter` (or full 64-bit `0xffffffffffffffffn` when `collisionGroups` is unset).
- `query` provides `categoryBits` and `maskBits`, both unsigned 64-bit `bigint` values in `[0n, 0xffffffffffffffffn]`. Out-of-range or non-`bigint` values throw `RangeError: invalid Box query filter` when `boxQueryFilter` is called.
- Returns `{ predicate }` with no 32-bit `groups` field. Unlike `boxContactFilter`, it does not honor signed `groupIndex` overrides and never invokes a host `custom` filter callback.
- For each candidate `(handle, collider)`, `predicate` requires both `(shape.categoryBits & query.maskBits) !== 0n` and `(query.categoryBits & shape.maskBits) !== 0n`. A one-directional intersection returns `false`.
- If the mapped `BoxShapeFilter` carries `proxyCategoryBits` (a Box3D leaf category retained across a non-regenerating edit), `predicate` additionally requires `(proxyCategoryBits & query.maskBits) !== 0n` before the current-category check.

### TypeScript signatures

```ts
function boxQueryFilter(filters: Filters, query: BoxQueryFilter): QueryFilter
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, boxContactFilter, boxQueryFilter, createWorld, raycastAll } from '@danielsimonjr/physjs';
```

### Basic Examples

Two spheres whose categories differ only above bit 32 are separated by the full-width 64-bit query predicate in `raycastAll`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(world, { type: 'static', position: [4, 0, 0] });
const right = addBody(world, { type: 'static', position: [8, 0, 0] });
const hLeft = addCollider(world, left, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const hRight = addCollider(world, right, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const filters = new Map([
  [hLeft, { categoryBits: 1n << 15n, maskBits: 0xffffffffffffffffn, groupIndex: 0, enableCustomFiltering: false }],
  [hRight, { categoryBits: 1n << 47n, maskBits: 0xffffffffffffffffn, groupIndex: 0, enableCustomFiltering: false }],
]);
const filter = boxQueryFilter(filters, { categoryBits: 1n << 63n, maskBits: 1n << 47n });
const hits = raycastAll(world, [0, 0, 0], [1, 0, 0], 10, filter);
assert.equal(filter.groups, undefined);
assert.equal(hits.length, 1);
assert.equal(hits[0].collider, hRight);
assert.ok(Math.abs(hits[0].distance - 7) < 1e-12);
console.log(hits.length, hits[0].distance);
```
**Out[1]=**
```text
1 7
```

### Scope

A collider absent from `filters` falls back to its PhysJS `collisionGroups`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static', position: [3, 0, 0] });
const h = addCollider(world, body, {
  shape: { type: 'sphere', radius: 1 },
  density: 1,
  collisionGroups: { membership: 2, filter: 4 },
});
const filter = boxQueryFilter(new Map(), { categoryBits: 4n, maskBits: 2n });
const hits = raycastAll(world, [0, 0, 0], [1, 0, 0], 10, filter);
assert.equal(hits.length, 1);
assert.ok(Math.abs(hits[0].distance - 2) < 1e-12);
console.log(hits.length, hits[0].distance);
```
**Out[2]=**
```text
1 2
```

### Properties and Relations

Queries ignore signed `groupIndex` overrides honored by `boxContactFilter`, and a retained `proxyCategoryBits` prunes queries whose mask omits the old leaf category.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'static' });
const hA = addCollider(world, a, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const hB = addCollider(world, b, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const groupFilters = new Map([
  [hA, { categoryBits: 1n, maskBits: 2n, groupIndex: 7, enableCustomFiltering: false }],
  [hB, { categoryBits: 4n, maskBits: 8n, groupIndex: 7, enableCustomFiltering: false }],
]);
const contactOk = boxContactFilter(world, groupFilters)({ colliderA: hA, colliderB: hB });
const queryOk = boxQueryFilter(groupFilters, { categoryBits: 8n, maskBits: 1n }).predicate(hA, world.colliders.byHandle.get(hA));
const staleFilters = new Map([
  [hA, { categoryBits: 2n, maskBits: 0xffffffffffffffffn, groupIndex: 0, enableCustomFiltering: false, proxyCategoryBits: 1n }],
]);
const staleOk = boxQueryFilter(staleFilters, { categoryBits: 2n, maskBits: 2n }).predicate(hA, world.colliders.byHandle.get(hA));
assert.equal(contactOk, true);
assert.equal(queryOk, false);
assert.equal(staleOk, false);
console.log(contactOk, queryOk, staleOk);
```
**Out[3]=**
```text
true false false
```

### Possible Issues

Bits outside `[0n, 2n**64n - 1n]` throw `RangeError`, and one-directional mask overlap returns `false`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const h = addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const filters = new Map([[h, { categoryBits: 1n, maskBits: 4n, groupIndex: 0, enableCustomFiltering: false }]]);
const oneWay = boxQueryFilter(filters, { categoryBits: 1n, maskBits: 1n }).predicate(h, world.colliders.byHandle.get(h));
let err = '';
try { boxQueryFilter(new Map(), { categoryBits: 0n, maskBits: -1n }); } catch (e) { err = e.name + ': ' + e.message; }
assert.equal(oneWay, false);
assert.equal(err, 'RangeError: invalid Box query filter');
console.log(oneWay, err);
```
**Out[4]=**
```text
false RangeError: invalid Box query filter
```

## See Also

See [`boxContactFilter`](boxContactFilter.md) for contact pair decisions with signed groups and custom callbacks, [`boxSceneQueries`](boxSceneQueries.md) and [`createBoxQueryIndex`](createBoxQueryIndex.md) for higher-level Box queries, [`decodeBoxSnapshot`](decodeBoxSnapshot.md), and [`replayBoxRecording`](replayBoxRecording.md).

[`boxContactFilter`](boxContactFilter.md) · [`boxSceneQueries`](boxSceneQueries.md) · [`createBoxQueryIndex`](createBoxQueryIndex.md) · [`decodeBoxSnapshot`](decodeBoxSnapshot.md) · [`replayBoxRecording`](replayBoxRecording.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-filters.ts#L288`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/box-filters.ts#L288)

<!-- END GENERATED -->
