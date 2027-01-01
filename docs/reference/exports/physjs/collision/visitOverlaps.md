[PhysJS Reference](../../index.md) / [Collision](index.md) / visitOverlaps

# visitOverlaps

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:510`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/queries.ts#L510)

**Usage**

```ts
visitOverlaps(world, shape, position, visitor, rotation?, filter?)
```

`visitOverlaps(world, shape, position, visitor, rotation?, filter?)` calls `visitor` for each collider that overlaps or touches a shape at a given pose, until the visitor returns `false`.

## Import

```ts
import { visitOverlaps } from '@danielsimonjr/physjs';
```

## Details

- `visitor` gets the collider handle and the body handle. It returns `true` to continue and `false` to stop. Another value throws a `TypeError`.
- The result is `{ visited, stopped }`: the number of calls, and `true` when the visitor stopped the search.
- The calls are in collider order. The search is lazy: colliders after a stop are not tested.
- The test uses the exact shapes, not only the bounding boxes. A touch counts as an overlap.
- `rotation` is a quaternion `[w, x, y, z]` in 3-D and `[angle]` about +z, in radians, in 2-D. The default is no rotation.
- The shape must have the dimension of the world. It is not added to the world and gives no contacts or events.
- `filter` can exclude a body, a collider, sensors, or body types, and can hold `flags`, `groups` and a `predicate`. Disabled colliders are never found.
- Sensors are found, unless the filter excludes them.
- The hits and the visitor calls give collider and body handles of `world`. A handle holds no world identity: used with another world, it can name an unrelated live collider or body.

### TypeScript signatures

```ts
function visitOverlaps(world: World, shape: ShapeDescriptor, position: NumericInput, visitor: OverlapVisitor, rotation?: NumericInput, filter?: QueryFilter): OverlapVisit
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, overlap, visitOverlaps } from '@danielsimonjr/physjs';
```

### Basic Examples

Collect the colliders that a circle of radius 5 m around `[7, 0]` overlaps.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const found = [];
const result = visitOverlaps(world, { type: 'circle', radius: 5 }, [7, 0], (collider) => {
  found.push(collider);
  return true;
});
assert.deepEqual(found, [near, mid]);
assert.deepEqual(found, [1, 2]);
assert.deepEqual(result, { visited: 2, stopped: false });
console.log(found, result);
```
**Out[1]=**
```text
[1,2] {"visited":2,"stopped":false}
```

### Scope

Stop at the first overlap. The visitor is called 1 time.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const result = visitOverlaps(world, { type: 'circle', radius: 50 }, [0, 0], () => false);
assert.deepEqual(result, { visited: 1, stopped: true });
console.log(result);
```
**Out[2]=**
```text
{"visited":1,"stopped":true}
```

A turned rectangle reaches a collider that the same rectangle without a turn does not reach. The counts are 0 and 1.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addCollider(world, addBody(world, { type: 'static', position: [0, 4] }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const bar = { type: 'rectangle', halfExtents: [4, 0.5] };
const flat = visitOverlaps(world, bar, [0, 0], () => true).visited;
const upright = visitOverlaps(world, bar, [0, 0], () => true, [Math.PI / 2]).visited;
assert.deepEqual([flat, upright], [0, 1]);
console.log([flat, upright]);
```
**Out[3]=**
```text
[0,1]
```

### Properties and Relations

`overlap` returns the same colliders as a list.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
const probe = { type: 'circle', radius: 5 };
const found = [];
visitOverlaps(world, probe, [7, 0], (collider) => found.push(collider) > 0);
const list = overlap(world, probe, [7, 0]);
assert.deepEqual(found, list);
assert.equal(list.length, 2);
console.log(list.length);
```
**Out[4]=**
```text
2
```

### Possible Issues

A visitor without a return value throws.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const [near, mid, far] = [5, 10, 15].map((x) => addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape, density: 1 }));
let message = '';
try {
  visitOverlaps(world, { type: 'circle', radius: 50 }, [0, 0], () => {});
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'TypeError: overlap visitor must return a boolean');
console.log(message);
```
**Out[5]=**
```text
TypeError: overlap visitor must return a boolean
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
visitOverlaps(world, { type: 'circle', radius: 50 }, [0, 0], (collider) => {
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

See [`overlap`](overlap.md) for a list, [`visitPointHits`](visitPointHits.md) for a point, [`visitAabb`](visitAabb.md) for bounding boxes, and [`shapeCast`](shapeCast.md) for a moving shape.

[`overlap`](overlap.md) · [`visitPointHits`](visitPointHits.md) · [`visitAabb`](visitAabb.md) · [`shapeCast`](shapeCast.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L510`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/queries.ts#L510)

<!-- END GENERATED -->
