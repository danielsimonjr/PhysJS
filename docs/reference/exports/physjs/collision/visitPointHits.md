[PhysJS Reference](../../index.md) / [Collision](index.md) / visitPointHits

# visitPointHits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:818`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/queries.ts#L818)

**Usage**

```ts
visitPointHits(world, point, visitor, filter?)
```

`visitPointHits(world, point, visitor, filter?)` calls `visitor` for each collider that contains a world point, until the visitor returns `false`. A point on the boundary counts.

## Import

```ts
import { visitPointHits } from '@danielsimonjr/physjs';
```

## Details

- `visitor` gets the collider handle and the body handle. It returns `true` to continue and `false` to stop. Another value throws a `TypeError`.
- The result is `{ visited, stopped }`: the number of calls, and `true` when the visitor stopped the search.
- The calls are in collider order. The search is lazy: colliders after a stop are not tested.
- `point` is in metres, with 3 components in 3-D and 2 components in 2-D.
- The test uses the exact shape, so a point in the corner of the bounding box of a circle is not a hit.
- `filter` can exclude a body, a collider, sensors, or body types, and can hold `flags`, `groups` and a `predicate`. Disabled colliders are never found.
- Sensors are found, unless the filter excludes them.
- The hits and the visitor calls give collider and body handles of `world`. A handle holds no world identity: used with another world, it can name an unrelated live collider or body.

### TypeScript signatures

```ts
function visitPointHits(world: World, point: NumericInput, visitor: OverlapVisitor, filter?: QueryFilter): OverlapVisit
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, pointQuery, visitPointHits } from '@danielsimonjr/physjs';
```

### Basic Examples

Find the collider at the point `[5.5, 0]`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const found = [];
visitPointHits(world, [5.5, 0], (collider) => {
  found.push(collider);
  return true;
});
assert.deepEqual(found, [near]);
assert.equal(near, 1);
console.log(found);
```
**Out[1]=**
```text
[1]
```

### Scope

Two colliders overlap at the point. The visitor stops after 1 call.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
for (const x of [0, 0.5]) addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 });
const all = visitPointHits(world, [0.2, 0], () => true);
const first = visitPointHits(world, [0.2, 0], () => false);
assert.deepEqual([all.visited, first.visited], [2, 1]);
console.log(all.visited, first.visited);
```
**Out[2]=**
```text
2 1
```

### Properties and Relations

`pointQuery` returns the same colliders as a list.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const found = [];
visitPointHits(world, [10, 0.5], (collider) => found.push(collider) > 0);
const list = pointQuery(world, [10, 0.5]);
assert.deepEqual(found, list);
assert.deepEqual(list, [mid]);
assert.equal(mid, 2);
console.log(list);
```
**Out[3]=**
```text
[2]
```

### Possible Issues

The boundary counts and the corner of the bounding box does not. The counts at `[6, 0]` and `[5.9, 0.9]` are 1 and 0.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const counts = [[6, 0], [5.9, 0.9]].map((p) => visitPointHits(world, p, () => true).visited);
assert.deepEqual(counts, [1, 0]);
console.log(counts);
```
**Out[4]=**
```text
[1,0]
```

A handle carries no world identity. The handle 1 that the visitor gets also names the unrelated first collider of another world.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const other = createWorld({ dims: 2 });
addCollider(other, addBody(other, { type: 'static' }), { shape: { type: 'circle', radius: 9 }, density: 1 });
let handle;
visitPointHits(world, [5, 0], (collider) => {
  handle = collider;
  return false;
});
const { radius } = getCollider(other, handle).shape;
assert.deepEqual([handle, radius], [1, 9]);
console.log(handle, radius);
```
**Out[5]=**
```text
1 9
```

## See Also

See [`pointQuery`](pointQuery.md) for a list, [`visitOverlaps`](visitOverlaps.md) for a shape, and [`projectPoint`](projectPoint.md) for the nearest surface.

[`pointQuery`](pointQuery.md) · [`visitOverlaps`](visitOverlaps.md) · [`projectPoint`](projectPoint.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L818`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/queries.ts#L818)

<!-- END GENERATED -->
