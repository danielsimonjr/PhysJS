[PhysJS Reference](../../index.md) / [Collision](index.md) / visitOverlaps

# visitOverlaps

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:321`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L321)

**Usage**

```ts
visitOverlaps(world, shape, position, visitor, rotation?, filter?)
```

`visitOverlaps(world, shape, position, visitor, rotation?, filter?)` feeds every collider that intersects or touches `shape` placed at `position` to a boolean visitor in collider order and ends the search the first time the visitor returns `false`.

## Import

```ts
import { visitOverlaps } from '@danielsimonjr/physjs';
```

## Details

- The query places an invisible proxy of `shape` (a validated `ShapeDescriptor`) at `position` with `rotation` and calls `visitor(colliderHandle, bodyHandle)` for every collider whose narrowphase separation against the proxy is `<= 0`, in metres: negative means penetration, zero means exact touching on a boundary. Colliders come in ascending handle order, the insertion order of `world.colliders`. The query shape is never added to the world and does not disturb broadphase caches or sleeping bodies.
- The visitor takes `visitor` as the fourth argument, before the optional `rotation` and `filter`, so a call that needs `filter` only must pass `undefined` for `rotation`. Returning `true` continues the traversal; returning `false` stops it and skips every remaining collider. A non-function `visitor` throws `TypeError: visitor must be a function`, and a callback return other than `true` or `false` throws `TypeError: overlap visitor must return a boolean` at the first offending call.
- The result is an `OverlapVisit` object with `visited` (the number of callbacks, including the one that stopped the query) and `stopped` (`true` exactly when the visitor returned `false` before the collider list ran out). A query with no matches returns `{ visited: 0, stopped: false }`.
- The traversal is lazy: candidates stream from the world one at a time, so a stop skips the remaining collision-group checks, bounding-box tests and narrowphase work. A `filter.predicate` therefore runs only for candidates reached before the stop, while `overlap` with the same predicate runs it for every candidate.
- `rotation` is a `[w, x, y, z]` quaternion in 3-D and a single-component `[angle]` in radians about +z in 2-D; positions are `[x, y, z]` in 3-D and `[x, y]` in 2-D. The quaternion is normalized on entry, and omitting `rotation` gives the identity orientation.
- The shape type must match the world: `validateShape` accepts only known types with well-formed parameters, then dimensionality is enforced (`requireWorldShape`), so a `'sphere'` in a 2-D world throws `RangeError`. Unknown types and unknown shape keys throw before any scene access.
- Candidates pass a bounding-box test first, then the exact test runs the same analytic, GJK and EPA kernels as `findContacts` (`proximity` against `colliderProxy`). One-sided chain segments can withhold a hit when the query shape approaches from the segment's back face (`acceptChainContact`).
- Sensor colliders are included unless the filter excludes them. The `filter` accepts `flags`, `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate`; disabled colliders and colliders of disabled bodies are invisible to every call, while sleeping colliders remain visible.
- A `'halfSpace'` (or 2-D `'halfSpace2d'`) query shape is the solid `n · (p - position) <= 0` with its plane through `position`, as in `overlap`.
- Companions: `overlap` returns the same match set as an array, `createQueryIndex` returns a captured-index object whose `index.visitOverlaps` runs the same visitor contract against frozen poses until `index.refresh()`, and `visitPointHits` and `visitAabb` share the `OverlapVisit` result type.

### TypeScript signatures

```ts
function visitOverlaps(world: World, shape: ShapeDescriptor, position: NumericInput, visitor: OverlapVisitor, rotation?: NumericInput, filter?: QueryFilter): OverlapVisit
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, overlap, visitOverlaps } from '@danielsimonjr/physjs';
```

### Basic Examples

A visitor receives each collider handle with its body handle: one sphere overlaps here, a probe clear of every collider visits nothing.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const add = (position) =>
  addCollider(world, addBody(world, { type: 'static', position }), { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
add([0, 0, 0]);
add([3, 0, 0]);
const query = { type: 'sphere', radius: 0.8 };
const pairs = [];
const stats = visitOverlaps(world, query, [0.3, 0, 0], (collider, body) => {
  pairs.push([collider, body]);
  return true;
});
console.log(JSON.stringify(stats));
console.log(JSON.stringify(pairs));
console.log(JSON.stringify(visitOverlaps(world, query, [5, 0, 0], () => true)));
```
**Out[1]=**
```text
{"visited":1,"stopped":false}
[[1,0]]
{"visited":0,"stopped":false}
```

Returning `false` ends the query after the current call: a stopping visitor counts one visit, a visitor that keeps going for one hit and then stops counts two.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const add = (position) =>
  addCollider(world, addBody(world, { type: 'static', position }), { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
add([0, 0, 0]);
add([1, 0, 0]);
add([2, 0, 0]);
const query = { type: 'sphere', radius: 0.6 };
console.log(JSON.stringify(visitOverlaps(world, query, [0, 0, 0], () => false)));
let calls = 0;
console.log(JSON.stringify(visitOverlaps(world, query, [0, 0, 0], () => ++calls < 2)));
```
**Out[2]=**
```text
{"visited":1,"stopped":true}
{"visited":2,"stopped":true}
```

### Scope

A planar scene: `rotation` is an angle in radians and `position` has two components, and the 90-degree turn brings the rectangle under the circle.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static', position: [0, 2.2] }), { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const query = { type: 'rectangle', halfExtents: [2, 0.5] };
const rotated = visitOverlaps(world, query, [0, 0], (collider, body) => {
  return true;
}, [Math.PI / 2]);
console.log(JSON.stringify(rotated));
console.log(JSON.stringify(visitOverlaps(world, query, [0, 0], () => true)));
```
**Out[3]=**
```text
{"visited":1,"stopped":false}
{"visited":0,"stopped":false}
```

The filter controls the candidate set: sensors are visited by default and dropped by `excludeSensors`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [0, 0, 0] }), { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [3, 0, 0] }), { shape: { type: 'sphere', radius: 0.5 }, density: 1, sensor: true });
const query = { type: 'sphere', radius: 1.2 };
const tally = (n) => (collider, body) => (n.count++, true);
const all = { count: 0 };
const solids = { count: 0 };
console.log(JSON.stringify(visitOverlaps(world, query, [1.5, 0, 0], tally(all))));
console.log(JSON.stringify(visitOverlaps(world, query, [1.5, 0, 0], tally(solids), undefined, { excludeSensors: true })));
console.log(all.count, solids.count);
```
**Out[4]=**
```text
{"visited":2,"stopped":false}
{"visited":1,"stopped":false}
2 1
```

### Properties and Relations

A visitor that keeps the handles of every hit reproduces `overlap` exactly: both run the same placement, bounding-box and narrowphase tests in the same order.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const query = { type: 'sphere', radius: 1.2 };
const gathered = [];
visitOverlaps(world, query, [1, 0, 0], (collider, body) => {
  gathered.push(collider);
  return true;
});
console.log(JSON.stringify(gathered));
console.log(JSON.stringify(overlap(world, query, [1, 0, 0])));
```
**Out[5]=**
```text
[1,2]
[1,2]
```

The traversal is lazy: a `predicate` in the filter runs for every candidate under `overlap` but stops as soon as a visitor returns `false`.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [3, 0, 0] }), { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const query = { type: 'sphere', radius: 0.8 };
let overlapCalls = 0;
overlap(world, query, [0.3, 0, 0], undefined, { predicate: () => (overlapCalls++, true) });
let visitCalls = 0;
const result = visitOverlaps(world, query, [0.3, 0, 0], () => false, undefined, { predicate: () => (visitCalls++, true) });
console.log(overlapCalls);
console.log(visitCalls);
console.log(JSON.stringify(result));
```
**Out[6]=**
```text
2
1
{"visited":1,"stopped":true}
```

### Possible Issues

Contract violations throw instead of skipping: a non-function visitor, a non-boolean return, and query shapes of the wrong dimension all raise before use.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const query = { type: 'sphere', radius: 1 };
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => visitOverlaps(world, query, [0, 0, 0], null));
attempt(() => visitOverlaps(world, query, [0, 0, 0], () => 1));
attempt(() => visitOverlaps(createWorld({ dims: 2 }), { type: 'sphere', radius: 1 }, [0, 0], () => true));
attempt(() => visitOverlaps(world, { type: 'rectangle', halfExtents: [1, 1] }, [0, 0, 0], () => true));
```
**Out[7]=**
```text
TypeError: visitor must be a function
TypeError: overlap visitor must return a boolean
RangeError: sphere is a 3-D shape; this world is 2-D
RangeError: rectangle is a 2-D shape; this world is 3-D
```

## See Also

See [`overlap`](overlap.md) for the array-returning form of the same query, [`pointQuery`](pointQuery.md) and its visitor [`visitPointHits`](visitPointHits.md) for the point-probe containment test, [`queryAabb`](queryAabb.md) and its visitor [`visitAabb`](visitAabb.md) for the broadphase-only variant, and [`collideMover`](collideMover.md) for the contact-plane query built on the same placement rule.

[`overlap`](overlap.md) · [`pointQuery`](pointQuery.md) · [`visitPointHits`](visitPointHits.md) · [`queryAabb`](queryAabb.md) · [`visitAabb`](visitAabb.md) · [`collideMover`](collideMover.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L321`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L321)

<!-- END GENERATED -->
