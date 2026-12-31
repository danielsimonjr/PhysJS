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

- The capture is a full copy of the body and collider stores (`structuredClone`) plus the world facts `time`, `steps`, `dims` and `gravity`; solver caches and application state are left out of the copy. The captured collider records are deeply frozen, and filter and visitor callbacks receive those frozen records.
- The returned object is frozen. Its capture facts are read-only: `revision` starts at 1 and increases by one per `refresh()`, `time` and `steps` record the state of the source world at capture, and `size` counts the enabled colliders (tree leaves plus half-space planes).
- Enabled colliders enter a bounding-volume tree built by a median split on the widest spread of box centroids; coincident boxes order ties by handle. Half-space colliders are unbounded, so they are indexed separately in a small list that every candidate filter tests linearly.
- Each query first prunes with AABB tests over the tree (`raycast`, `queryAabb`, `overlap` family) or with point-to-box distances and best-first traversal (`projectPoint` family), then hands the surviving captured handles, sorted ascending, to the same scene-query implementations the world uses. Results therefore match the direct calls `raycast(world, ...)`, `raycastAll`, `projectPoint`, `pointQuery`, `queryAabb`, `overlap` and `shapeCast` on the captured scene.
- Queries report captured handles and captured geometry until `refresh()`, which atomically replaces the capture of the same source world: geometry edits, enable changes, added or removed bodies become visible only after a refresh. Inputs are validated before candidate pruning, so invalid inputs throw even when the tree is empty.
- Query filters run on the captured records, and a `predicate` callback sees only the leaves that survived the AABB pruning, fewer records than a full scene scan. The index carries 16 query methods: `raycast`, `raycastAll`, `visitRayHits`, `projectPoint`, `projectPointAndGetFeature`, `pointQuery`, `visitPointHits`, `queryAabb`, `visitAabb`, `overlap`, `visitOverlaps`, `collideMover`, `shapeCast`, `shapeCastAll`, `visitShapeHits`.

### TypeScript signatures

```ts
function createQueryIndex(world: World): QueryIndex
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createQueryIndex, createWorld, projectPoint, queryAabb, setColliderEnabled, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Create the index and read its capture facts: revision 1, the clocks of the source world at capture and the enabled collider count.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const index = createQueryIndex(world);
console.log(JSON.stringify([index.revision, index.time, index.steps, index.size]));
```
**Out[1]=**
```text
[1,0,0,1]
```

Query the capture directly: a ray from the sphere surface and a point inside the circle.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const index = createQueryIndex(world);
console.log(JSON.stringify([index.raycast([2, 0], [-1, 0])?.distance, index.pointQuery([0, 0])]));
```
**Out[2]=**
```text
[1.5,[1]]
```

### Scope

The capture is frozen: the world moves and steps, but the index keeps answering from the captured generation.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const index = createQueryIndex(world);
setPosition(world, body, [9, 0, 0]);
step(world, 0.1);
console.log(JSON.stringify([index.pointQuery([0, 0, 0]), index.pointQuery([9, 0, 0]), index.time, index.steps, world.time]));
```
**Out[3]=**
```text
[[1],[],0,0,0.1]
```

`refresh()` re-captures the source world atomically: the clocks and the geometry jump to the current world state and `revision` advances by one.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const index = createQueryIndex(world);
setPosition(world, body, [9, 0, 0]);
step(world, 0.1);
index.refresh();
console.log(JSON.stringify([index.revision, index.time, index.steps, index.pointQuery([9, 0, 0]), world.time]));
```
**Out[4]=**
```text
[2,0.1,1,[1],0.1]
```

`size` counts enabled colliders only: a disabled collider is left out of the capture.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const ball = { type: 'circle', radius: 0.5 };
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: ball, density: 1 });
const b = addCollider(world, body, { shape: ball, density: 1 });
setColliderEnabled(world, b, false);
const index = createQueryIndex(world);
console.log(JSON.stringify([index.size, index.pointQuery([0, 0])]));
```
**Out[5]=**
```text
[1,[1]]
```

### Properties and Relations

The indexed queries equal the direct scene queries on the captured scene: handles and distances match `queryAabb` and `raycast`.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [1, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.4 }, density: 1 });
const index = createQueryIndex(world);
console.log(JSON.stringify([index.queryAabb([0, 0], [2, 1]), queryAabb(world, [0, 0], [2, 1]), index.raycast([2, 0], [-1, 0])?.collider]));
```
**Out[6]=**
```text
[[1],[1],1]
```

The index and the records it hands to callbacks are frozen: callbacks receive snapshot data, never live records of the world.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'circle', radius: 0.4 }, density: 1 });
const index = createQueryIndex(world);
const frozen = { index: Object.isFrozen(index), collider: false };
index.pointQuery([0, 0], { predicate: (handle, collider) => { frozen.collider = Object.isFrozen(collider); return true; } });
console.log(JSON.stringify(frozen));
```
**Out[7]=**
```text
{"index":true,"collider":true}
```

### Possible Issues

Inputs are validated before candidate pruning, so the standard scene-query validations throw even when the tree is empty.

**In[8]:=**
```ts
const index = createQueryIndex(createWorld({ dims: 3 }));
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => index.raycast([1, 1, 1], [0, 0, 0]));
attempt(() => index.raycast([1, 1, 1], [1, 0, 0], -1));
attempt(() => index.queryAabb([2, 2, 2], [1, 1, 1]));
attempt(() => index.projectPoint([0, 0, 0], { solid: 'yes' }));
attempt(() => index.shapeCast({ type: 'sphere', radius: 0.5 }, [1, 1, 1], [0, 0, 0], { skin: -1 }));
```
**Out[8]=**
```text
RangeError: direction must not be the zero vector
RangeError: maxDistance must be a number > 0 (Infinity allowed); got -1
RangeError: min must not exceed max
TypeError: solid must be boolean
RangeError: skin must be finite and nonnegative
```

Results name captured handles of captured geometry: a collider disabled after capture stays queryable until `refresh()`, and a stale index can name handles of removed colliders.

**In[9]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const index = createQueryIndex(world);
setColliderEnabled(world, h, false);
const before = JSON.stringify(index.pointQuery([0, 0]));
index.refresh();
const after = JSON.stringify(index.pointQuery([0, 0]));
console.log(before + ' ' + after + ' size=' + index.size);
```
**Out[9]=**
```text
[1] [] size=0
```

## See Also

See [`createWorld`](createWorld.md) for the world to capture, [`raycast`](raycast.md) and [`raycastAll`](raycastAll.md) for the matching direct scene queries, [`pointQuery`](pointQuery.md) and [`queryAabb`](queryAabb.md) for the contained-handle queries, and [`shapeCast`](shapeCast.md) and [`projectPoint`](projectPoint.md) for casting and projection.

[`createWorld`](../world/createWorld.md) · [`raycast`](raycast.md) · [`raycastAll`](raycastAll.md) · [`pointQuery`](pointQuery.md) · [`queryAabb`](queryAabb.md) · [`projectPoint`](projectPoint.md) · [`shapeCast`](shapeCast.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/query-index.ts#L168`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/query-index.ts#L168)

<!-- END GENERATED -->
