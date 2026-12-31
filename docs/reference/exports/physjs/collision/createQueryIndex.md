[PhysJS Reference](../../index.md) / [Collision](index.md) / createQueryIndex

# createQueryIndex

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/query-index.ts:168`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/query-index.ts#L168)

**Usage**

```ts
createQueryIndex(world)
```

`createQueryIndex(world)` captures a fixed snapshot of the body and collider stores of `world` and returns a frozen spatial index that answers scene queries against that snapshot until `refresh()` re-captures it.

## Import

```ts
import { createQueryIndex } from '@danielsimonjr/physjs';
```

## Details

- The capture is a full copy of the body and collider stores (`structuredClone`) together with the clock values `time` and `steps`. Solver caches and application state are not copied. Every captured record of an enabled collider is deeply frozen, and a filter `predicate` receives that frozen record. Visitor callbacks receive hits or handles, not records.
- The returned object is frozen. Its capture facts are read-only: `revision` starts at 1 and increases by one per `refresh()`, `time` (in seconds) and `steps` record the state of the source world at capture, and `size` counts the enabled colliders on enabled bodies (tree leaves plus half-spaces).
- Bounded colliders enter a bounding-volume tree built by a median split on the axis with the widest spread of box centres; equal centres on that axis are ordered by handle. Half-space colliders are unbounded, so a separate list holds them and every query considers them without a tree test.
- Ray, point, box, overlap, mover and shape-cast queries first reject tree branches by bounding box, then pass the remaining colliders, in ascending handle order, to the same scene-query functions that the world uses. `projectPoint` and `projectPointAndGetFeature` visit the nearer branches first and skip a branch that is farther away than the best projection. The results match the direct calls on the captured scene.
- Queries report captured handles and captured geometry until `refresh()`, which replaces the capture of the same source world in one operation. Pose and geometry edits, enable changes, and added or removed bodies become visible only after a refresh. Until then a result can name a handle that is no longer live in the source world. A handle holds no world identity: used with another world, it can name an unrelated live collider or body.
- Query filters run on the captured records. A `predicate` runs only for colliders that survive the bounding-box tests, so it can run fewer times, and in a different order, than in a direct query. `excludeBody` and `excludeCollider` are compared by number and are not checked for liveness.
- The index carries 15 query methods, each with the arguments of the scene function of the same name without `world`: `raycast`, `raycastAll`, `visitRayHits`, `projectPoint`, `projectPointAndGetFeature`, `pointQuery`, `visitPointHits`, `queryAabb`, `visitAabb`, `overlap`, `visitOverlaps`, `collideMover`, `shapeCast`, `shapeCastAll`, `visitShapeHits`.

### TypeScript signatures

```ts
function createQueryIndex(world: World): QueryIndex
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
import { addBody, addCollider, createQueryIndex, createWorld, getCollider, queryAabb, raycast, removeCollider, setColliderEnabled, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Create the index and read its capture facts: revision 1, the clocks of the source world at capture (0 s, 0 steps) and the enabled collider count, 1.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const index = createQueryIndex(world);
assert.equal(index.revision, 1);
assert.equal(index.time, 0);
assert.equal(index.steps, 0);
assert.equal(index.size, 1);
console.log(JSON.stringify([index.revision, index.time, index.steps, index.size]));
```
**Out[1]=**
```text
[1,0,0,1]
```

Query the capture directly: a ray that starts 2 m from the centre of a circle of radius 0.5 m travels 1.5 m to its surface, and the centre point is inside collider 1.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const index = createQueryIndex(world);
const distance = index.raycast([2, 0], [-1, 0])?.distance;
const inside = index.pointQuery([0, 0]);
assert.equal(distance, 1.5);
assert.deepEqual(inside, [1]);
console.log(JSON.stringify([distance, inside]));
```
**Out[2]=**
```text
[1.5,[1]]
```

### Scope

The capture is fixed: the world moves and steps to 0.1 s, but the index still finds the body at its captured position and reports time 0 and 0 steps.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const index = createQueryIndex(world);
setPosition(world, body, [9, 0, 0]);
step(world, 0.1);
const atOrigin = index.pointQuery([0, 0, 0]);
const atTarget = index.pointQuery([9, 0, 0]);
assert.deepEqual(atOrigin, [1]);
assert.deepEqual(atTarget, []);
assert.equal(index.time, 0);
assert.equal(index.steps, 0);
assert.equal(world.time, 0.1);
console.log(JSON.stringify([atOrigin, atTarget, index.time, index.steps, world.time]));
```
**Out[3]=**
```text
[[1],[],0,0,0.1]
```

`refresh()` re-captures the source world: `revision` becomes 2, and the clocks (0.1 s, 1 step) and the geometry change to the current world state.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const index = createQueryIndex(world);
setPosition(world, body, [9, 0, 0]);
step(world, 0.1);
index.refresh();
const atTarget = index.pointQuery([9, 0, 0]);
assert.equal(index.revision, 2);
assert.equal(index.time, 0.1);
assert.equal(index.steps, 1);
assert.deepEqual(atTarget, [1]);
assert.equal(world.time, 0.1);
console.log(JSON.stringify([index.revision, index.time, index.steps, atTarget, world.time]));
```
**Out[4]=**
```text
[2,0.1,1,[1],0.1]
```

`size` counts enabled colliders only: of two colliders at the origin, the disabled one is not counted and is not found, so the index reports size 1 and handle 1.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const ball = { type: 'circle', radius: 0.5 };
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: ball, density: 1 });
const b = addCollider(world, body, { shape: ball, density: 1 });
setColliderEnabled(world, b, false);
const index = createQueryIndex(world);
const hits = index.pointQuery([0, 0]);
assert.equal(index.size, 1);
assert.deepEqual(hits, [1]);
console.log(JSON.stringify([index.size, hits]));
```
**Out[5]=**
```text
[1,[1]]
```

### Properties and Relations

The indexed queries equal the direct scene queries on the captured scene: `queryAabb` returns the same handles and `raycast` returns the same hit on collider 1.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [1, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.4 }, density: 1 });
const index = createQueryIndex(world);
const indexed = index.queryAabb([0, 0], [2, 1]);
const direct = queryAabb(world, [0, 0], [2, 1]);
const hit = index.raycast([2, 0], [-1, 0]);
assert.deepEqual(indexed, [1]);
assert.deepEqual(direct, [1]);
assert.equal(hit?.collider, 1);
assert.deepEqual(hit, raycast(world, [2, 0], [-1, 0]));
console.log(JSON.stringify([indexed, direct, hit?.collider]));
```
**Out[6]=**
```text
[[1],[1],1]
```

The index and the records it hands to a filter `predicate` are frozen: the predicate receives snapshot data, never a live record of the world.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 0.4 }, density: 1 });
const index = createQueryIndex(world);
const frozen = { index: Object.isFrozen(index), collider: false };
index.pointQuery([0, 0], {
  predicate: (handle, collider) => {
    frozen.collider = Object.isFrozen(collider);
    assert.notEqual(collider, getCollider(world, h));
    return true;
  },
});
assert.deepEqual(frozen, { index: true, collider: true });
console.log(JSON.stringify(frozen));
```
**Out[7]=**
```text
{"index":true,"collider":true}
```

### Possible Issues

An empty index still validates its inputs: the standard scene-query errors are thrown even when there is no collider to test.

**In[8]:=**
```ts
const index = createQueryIndex(createWorld({ dims: 3 }));
const errors = [];
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    errors.push(e.name + ': ' + e.message);
  }
};
attempt(() => index.raycast([1, 1, 1], [0, 0, 0]));
attempt(() => index.raycast([1, 1, 1], [1, 0, 0], -1));
attempt(() => index.queryAabb([2, 2, 2], [1, 1, 1]));
attempt(() => index.projectPoint([0, 0, 0], { solid: 'yes' }));
attempt(() => index.shapeCast({ type: 'sphere', radius: 0.5 }, [1, 1, 1], [0, 0, 0], { skin: -1 }));
assert.deepEqual(errors, [
  'RangeError: direction must not be the zero vector',
  'RangeError: maxDistance must be a number > 0 (Infinity allowed); got -1',
  'RangeError: min must not exceed max',
  'TypeError: solid must be boolean',
  'RangeError: skin must be finite and nonnegative',
]);
console.log(errors.join('\n'));
```
**Out[8]=**
```text
RangeError: direction must not be the zero vector
RangeError: maxDistance must be a number > 0 (Infinity allowed); got -1
RangeError: min must not exceed max
TypeError: solid must be boolean
RangeError: skin must be finite and nonnegative
```

A collider disabled after the capture stays queryable until `refresh()`: the point query returns [1] before the refresh and nothing after it, when the size is 0.

**In[9]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const index = createQueryIndex(world);
setColliderEnabled(world, h, false);
const before = index.pointQuery([0, 0]);
index.refresh();
const after = index.pointQuery([0, 0]);
assert.deepEqual(before, [1]);
assert.deepEqual(after, []);
assert.equal(index.size, 0);
console.log(JSON.stringify(before) + ' ' + JSON.stringify(after) + ' size=' + index.size);
```
**Out[9]=**
```text
[1] [] size=0
```

An index that is not refreshed can name a removed collider: the query still returns handle 1, but the source world no longer has a record for it.

**In[10]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const index = createQueryIndex(world);
removeCollider(world, h);
const hits = index.pointQuery([0, 0]);
const removed = getCollider(world, h) === undefined;
assert.deepEqual(hits, [1]);
assert.equal(removed, true);
console.log(JSON.stringify({ hits, removed }));
```
**Out[10]=**
```text
{"hits":[1],"removed":true}
```

A handle in a result carries no world identity. The collider handle 1 from the index of one world also names the unrelated first collider of another world, which has a radius of 9 m.

**In[11]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const other = createWorld({ dims: 2 });
addCollider(other, addBody(other, { type: 'static' }), { shape: { type: 'circle', radius: 9 }, density: 1 });
const [handle] = createQueryIndex(world).pointQuery([0, 0]);
const { radius } = getCollider(other, handle).shape;
assert.equal(handle, 1);
assert.equal(radius, 9);
console.log(handle, radius);
```
**Out[11]=**
```text
1 9
```

## See Also

See [`createWorld`](../world/createWorld.md) for the world to capture, [`raycast`](raycast.md) and [`raycastAll`](raycastAll.md) for the matching direct ray queries, [`pointQuery`](pointQuery.md) for the colliders that contain a point, [`queryAabb`](queryAabb.md) for the colliders whose bounds overlap a box, and [`shapeCast`](shapeCast.md) and [`projectPoint`](projectPoint.md) for casting and projection.

[`createWorld`](../world/createWorld.md) · [`raycast`](raycast.md) · [`raycastAll`](raycastAll.md) · [`pointQuery`](pointQuery.md) · [`queryAabb`](queryAabb.md) · [`projectPoint`](projectPoint.md) · [`shapeCast`](shapeCast.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/query-index.ts#L168`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/query-index.ts#L168)

<!-- END GENERATED -->
