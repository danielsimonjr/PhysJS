[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / firstBoxHits

# firstBoxHits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-scene.ts:95`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-scene.ts#L95)

**Usage**

```ts
firstBoxHits(hits)
```

`firstBoxHits(hits)` returns a new array keeping the first hit for each distinct native `shapeId` and all hits without a `shapeId`, preserving input order.

## Import

```ts
import { firstBoxHits } from '@danielsimonjr/physjs';
```

## Details

- `boxSceneQueries` and `createBoxQueryIndex` apply `firstBoxHits` to ray, sweep, and overlap results unless `perCollider: true` is passed, collapsing multi-collider Box3D meshes, height fields, and compounds onto their earliest reported hit.
- Deduplication tracks `shapeId` (`bigint`, including native generation) in a `Set<bigint>`. Hits with `shapeId === undefined` (unbound local colliders) are never deduplicated and never suppress bound hits.
- The input array is not mutated and retained elements are the original hit object references, not clones.
- Because `shapeId` is a `bigint`, serialize results by converting `shapeId` explicitly (for example `String(h.shapeId)`) rather than passing raw hits directly to `JSON.stringify`.

### TypeScript signatures

```ts
function firstBoxHits<T extends BoxHitIdentity>(hits: readonly T[]): T[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { firstBoxHits } from '@danielsimonjr/physjs';
```

### Basic Examples

Keep only the first hit per native `shapeId` while preserving input order.

**In[1]:=**
```ts
const hits = [
  { collider: 1, shapeId: 100n },
  { collider: 2, shapeId: 100n },
  { collider: 3, shapeId: 200n },
  { collider: 4, shapeId: 100n },
];
const kept = firstBoxHits(hits);
const ids = kept.map((h) => h.collider);
assert.equal(kept.length, 2);
assert.deepEqual(ids, [1, 3]);
assert.equal(kept[0].shapeId, 100n);
assert.equal(kept[1].shapeId, 200n);
console.log(ids);
```
**Out[1]=**
```text
[1,3]
```

### Scope

Compound or mesh children sharing one `shapeId` collapse onto the first reported child, while unbound hits (`shapeId === undefined`) are all retained.

**In[2]:=**
```ts
const hits = [
  { collider: 7 },
  { collider: 4, shapeId: 77n, childIndex: 0 },
  { collider: 4, shapeId: 77n, childIndex: 1 },
  { collider: 10 },
];
const kept = firstBoxHits(hits);
const colliders = kept.map((h) => h.collider);
assert.equal(kept.length, 3);
assert.deepEqual(colliders, [7, 4, 10]);
assert.equal(kept[1].childIndex, 0);
console.log(colliders, kept[1].childIndex);
```
**Out[2]=**
```text
[7,4,10] 0
```

### Properties and Relations

`firstBoxHits` is idempotent, does not mutate the input array, and preserves original object identity for retained hits.

**In[3]:=**
```ts
const first = { collider: 1, shapeId: 9n, userMaterialId: 3n };
const hits = [first, { collider: 2, shapeId: 9n, userMaterialId: 4n }];
const once = firstBoxHits(hits);
const twice = firstBoxHits(once);
assert.equal(hits.length, 2);
assert.equal(once.length, 1);
assert.equal(once !== hits, true);
assert.equal(once[0] === first, true);
assert.deepEqual(twice, once);
console.log(once.length, hits.length, once[0] === first);
```
**Out[3]=**
```text
1 2 true
```

### Possible Issues

Empty input returns a fresh empty array, and multiple unbound hits do not collapse into each other.

**In[4]:=**
```ts
const empty = firstBoxHits([]);
const unbound = firstBoxHits([{ collider: 1 }, { collider: 2 }, { collider: 3 }]);
assert.equal(empty.length, 0);
assert.equal(unbound.length, 3);
console.log(empty.length, unbound.length);
```
**Out[4]=**
```text
0 3
```

## See Also

See [`boxSceneQueries`](boxSceneQueries.md) and [`createBoxQueryIndex`](createBoxQueryIndex.md), which apply `firstBoxHits` by default unless `perCollider: true`, and [`BoxHitIdentity`](BoxHitIdentity.md).

[`boxSceneQueries`](boxSceneQueries.md) · [`createBoxQueryIndex`](createBoxQueryIndex.md) · [`BoxHitIdentity`](BoxHitIdentity.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-scene.ts#L95`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-scene.ts#L95)

<!-- END GENERATED -->
