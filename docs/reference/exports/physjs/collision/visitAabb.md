[PhysJS Reference](../../index.md) / [Collision](index.md) / visitAabb

# visitAabb

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:844`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/queries.ts#L844)

**Usage**

```ts
visitAabb(world, min, max, visitor, filter?)
```

`visitAabb(world, min, max, visitor, filter?)` calls `visitor` for each collider whose bounding box overlaps the box from `min` to `max`, until the visitor returns `false`.

## Import

```ts
import { visitAabb } from '@danielsimonjr/physjs';
```

## Details

- `visitor` gets the collider handle and the body handle. It returns `true` to continue and `false` to stop. Another value throws a `TypeError`.
- The result is `{ visited, stopped }`: the number of calls, and `true` when the visitor stopped the search.
- The calls are in collider order. The search is lazy: colliders after a stop are not tested.
- Only the bounding boxes are compared. A collider near a corner can be visited although its shape does not touch the box. Use `visitOverlaps` for an exact test.
- `min` and `max` are world points in metres, with 3 components in 3-D and 2 components in 2-D. A `min` component greater than `max` throws a `RangeError`.
- A half-space is tested by its plane, because it has no finite bounding box.
- `filter` can exclude a body, a collider, sensors, or body types, and can hold `flags`, `groups` and a `predicate`. Disabled colliders are never found.
- Sensors are found, unless the filter excludes them.
- The hits and the visitor calls give collider and body handles of `world`. A handle holds no world identity: used with another world, it can name an unrelated live collider or body.

### TypeScript signatures

```ts
function visitAabb(world: World, min: NumericInput, max: NumericInput, visitor: OverlapVisitor, filter?: QueryFilter): OverlapVisit
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, queryAabb, visitAabb, visitOverlaps } from '@danielsimonjr/physjs';
```

### Basic Examples

Find the colliders in the region from x = 0 to x = 9.5.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const found = [];
visitAabb(world, [0, -1], [9.5, 1], (collider) => {
  found.push(collider);
  return true;
});
assert.deepEqual(found, [near, mid]);
assert.deepEqual(found, [1, 2]);
console.log(found);
```
**Out[1]=**
```text
[1,2]
```

### Scope

Use a filter for the body type. The dynamic body is the only result.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const ball = addCollider(world, addBody(world, { type: 'dynamic', position: [7, 0] }), { shape, density: 1 });
const found = [];
visitAabb(world, [0, -1], [20, 1], (collider) => found.push(collider) > 0, { types: ['dynamic'] });
assert.deepEqual(found, [ball]);
assert.equal(ball, 4);
console.log(found);
```
**Out[2]=**
```text
[4]
```

### Properties and Relations

`queryAabb` returns the same colliders as a list of 3.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const found = [];
visitAabb(world, [0, -1], [20, 1], (collider) => found.push(collider) > 0);
const list = queryAabb(world, [0, -1], [20, 1]);
assert.deepEqual(found, list);
assert.equal(list.length, 3);
console.log(list.length);
```
**Out[3]=**
```text
3
```

### Possible Issues

A box near the corner of the bounding box finds the circle. The exact test does not. The counts are 1 and 0.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const box = visitAabb(world, [5.8, 0.8], [6, 1], () => true).visited;
const exact = visitOverlaps(world, { type: 'rectangle', halfExtents: [0.1, 0.1] }, [5.9, 0.9], () => true).visited;
assert.deepEqual([box, exact], [1, 0]);
console.log([box, exact]);
```
**Out[4]=**
```text
[1,0]
```

The corners must be in order.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
let message = '';
try {
  visitAabb(world, [1, 0], [0, 1], () => true);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: min must not exceed max');
console.log(message);
```
**Out[5]=**
```text
RangeError: min must not exceed max
```

A handle carries no world identity. The handle 1 that the visitor gets also names the unrelated first collider of another world.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const other = createWorld({ dims: 2 });
addCollider(other, addBody(other, { type: 'static' }), { shape: { type: 'circle', radius: 9 }, density: 1 });
let handle;
visitAabb(world, [0, -1], [20, 1], (collider) => {
  handle = collider;
  return false;
});
const { radius } = getCollider(other, handle).shape;
assert.deepEqual([handle, radius], [1, 9]);
console.log(handle, radius);
```
**Out[6]=**
```text
1 9
```

## See Also

See [`queryAabb`](queryAabb.md) for a list, [`visitOverlaps`](visitOverlaps.md) for an exact test, and [`createQueryIndex`](createQueryIndex.md) for many queries.

[`queryAabb`](queryAabb.md) · [`visitOverlaps`](visitOverlaps.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L844`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/queries.ts#L844)

<!-- END GENERATED -->
