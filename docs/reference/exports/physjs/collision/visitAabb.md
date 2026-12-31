[PhysJS Reference](../../index.md) / [Collision](index.md) / visitAabb

# visitAabb

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:567`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L567)

**Usage**

```ts
visitAabb(world, min, max, visitor, filter?)
```

`visitAabb(world, min, max, visitor, filter?)` streams the broadphase box query: it calls `visitor(collider, body)` once for every live collider whose world-frame axis-aligned bounding box overlaps the query box, in ascending collider-handle order, and returns `{ visited, stopped }`, where `stopped` records whether the visitor terminated the run.

## Import

```ts
import { visitAabb } from '@danielsimonjr/physjs';
```

## Details

- `min` and `max` are the opposite corner points of an axis-aligned world-frame box in metres, validated exactly as in `queryAabb`: `[x, y, z]` in a 3-D world, `[x, y]` in a 2-D world; a wrong shape throws `TypeError: min must be an array of N numbers; got ...`, a non-finite component throws `RangeError: min[k] must be a finite number; got ...`, and any `min` component greater than the matching `max` component throws `RangeError: min must not exceed max` before the first callback.
- `visitor` receives `(collider, body)` — the collider's handle and the handle of the body that owns it. The call validates the visitor before the scan: a non-function argument throws `TypeError: visitor must be a function`, and a callback that returns something other than a boolean throws `TypeError: overlap visitor must return a boolean` at the call that misbehaved. Return `true` to continue and `false` to stop.
- The visited set is the same set `queryAabb` returns, tested the same inclusive way: `aabbOverlap(queryBox, colliderAabb(world, collider))` for finite shapes, and the plane test `touchesPlane` for half-space colliders, so the box must reach or cross the plane to visit one. Matching colliders are visited in collider-handle (creation) order.
- The generator underneath is lazy: each candidate is only bounds-checked and plane-tested when the visitor asks for the next one, so a visitor that returns `false` after the first stop skips the remaining bounds tests. With no matches the callback is never called and the result is `{ visited: 0, stopped: false }`.
- The optional `filter` is the shared `QueryFilter`: `flags` (integer mask 0 to 0x1f; `EXCLUDE_SENSORS` 8 and the body-class flags apply here as in every query), `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate(handle, record)`. Sensor colliders are visited by default; disabled colliders and colliders on disabled bodies never count; sleeping bodies still count.
- Because the test compares bounds only, a visited collider is a broadphase candidate, not a proof of narrow-phase overlap: use `visitOverlaps` when exact shape overlap matters, `visitPointHits` for point containment, or `visitAabb` as the cheap outer loop of a custom compound query.
- Companions: `queryAabb` collects the same handles into an array; `createQueryIndex(world).visitAabb` runs the identical visitor over a captured index until geometry changes and `refresh()` is called; contrary to `visitRayHits` and `visitShapeHits`, which take numeric callbacks with clipping semantics and return a `CastVisit`, this visitor is purely boolean and never shortens a search.
- The call reads the scene only and mutates nothing; no `step` is needed before querying a freshly built world.

### TypeScript signatures

```ts
function visitAabb(world: World, min: NumericInput, max: NumericInput, visitor: OverlapVisitor, filter?: QueryFilter): OverlapVisit
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createQueryIndex, createWorld, queryAabb, visitAabb } from '@danielsimonjr/physjs';
```

### Basic Examples

Two nested spheres at the origin: the visitor sees both colliders when it keeps going, and only the first when it stops.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const anchor = addBody(world, { type: 'static' });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 2 }, density: 1 });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(visitAabb(world, [-0.5, 0, 0], [0.5, 0, 0], () => true)));
console.log(JSON.stringify(visitAabb(world, [-0.5, 0, 0], [0.5, 0, 0], () => false)));
```
**Out[1]=**
```text
{"visited":2,"stopped":false}
{"visited":1,"stopped":true}
```

The visitor receives the collider handle and the body that owns it; collecting the pairs visits both colliders, one per body.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const left = addBody(world, { type: 'static' });
const right = addBody(world, { type: 'dynamic', mass: 1 });
addCollider(world, left, { shape: { type: 'box', halfExtents: [1, 1, 1] }, density: 1 });
addCollider(world, right, { shape: { type: 'box', halfExtents: [1, 1, 1] }, density: 1 });
const seen = [];
const visit = visitAabb(world, [-0.5, 0, 0], [0.5, 1, 1], (collider, body) => {
  seen.push([collider, body]);
  return true;
});
console.log(JSON.stringify(seen));
console.log(JSON.stringify(visit));
```
**Out[2]=**
```text
[[1,0],[2,1]]
{"visited":2,"stopped":false}
```

### Scope

Filtering with the query filter: sensors count by default and `excludeSensors` removes them from the visit.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const solid = addBody(world, { type: 'static' });
addCollider(world, solid, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const zone = addBody(world, { type: 'static' });
addCollider(world, zone, { shape: { type: 'sphere', radius: 1 }, density: 1, sensor: true });
const keep = visitAabb(world, [-0.5, 0, 0], [0.5, 0, 0], () => true);
const drop = visitAabb(world, [-0.5, 0, 0], [0.5, 0, 0], () => true, { excludeSensors: true });
console.log(JSON.stringify(keep) + ' ' + JSON.stringify(drop));
```
**Out[3]=**
```text
{"visited":2,"stopped":false} {"visited":1,"stopped":false}
```

A region clear of every collider's bounds visits nothing and never calls the visitor.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const holder = addBody(world, { type: 'static' });
addCollider(world, holder, { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(visitAabb(world, [5, 5, 5], [6, 6, 6], () => false)));
```
**Out[4]=**
```text
{"visited":0,"stopped":false}
```

### Properties and Relations

`visitAabb` walks exactly the handle sequence `queryAabb` returns: collecting through the visitor reproduces the array form.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const ball = addBody(world, { type: 'static', position: [5, 0, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const block = addBody(world, { type: 'static', position: [0, 0, 5] });
addCollider(world, block, { shape: { type: 'box', halfExtents: [2, 1, 1] }, density: 1 });
const min = [4.5, -1, -1];
const max = [6, 1, 1];
const seen = [];
visitAabb(world, min, max, (collider) => {
  seen.push(collider);
  return true;
});
console.log(JSON.stringify(seen));
console.log(JSON.stringify(queryAabb(world, min, max)) === JSON.stringify(seen));
```
**Out[5]=**
```text
[1]
true
```

`createQueryIndex(world).visitAabb` runs the identical visit over the captured index.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const anchor = addBody(world, { type: 'static' });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 2 }, density: 1 });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const index = createQueryIndex(world);
console.log(JSON.stringify(index.visitAabb([-0.5, 0, 0], [0.5, 0, 0], () => true)));
```
**Out[6]=**
```text
{"visited":2,"stopped":false}
```

A half-space collider is tested against its plane: a box touching the plane visits it, a box strictly on the open side does not.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1 });
console.log(JSON.stringify(visitAabb(world, [-2, 0, -2], [2, 1, 2], () => true)));
console.log(JSON.stringify(visitAabb(world, [-2, 0.1, -2], [2, 1, 2], () => true)));
```
**Out[7]=**
```text
{"visited":1,"stopped":false}
{"visited":0,"stopped":false}
```

### Possible Issues

An inverted box throws before the first callback, a non-boolean return throws at the offending call, and a non-function visitor throws on entry.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const holder = addBody(world, { type: 'static' });
addCollider(world, holder, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const attempt = (min, max, visitor) => {
  try {
    visitAabb(world, min, max, visitor);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([1, 0, 0], [0, 0, 0], () => true);
attempt([-0.5, 0, 0], [0.5, 0, 0], () => 0);
attempt([-0.5, 0, 0], [0.5, 0, 0], null);
```
**Out[8]=**
```text
RangeError: min must not exceed max
TypeError: overlap visitor must return a boolean
TypeError: visitor must be a function
```

## See Also

See [`queryAabb`](queryAabb.md) for the array-returning form of the same scan, [`visitOverlaps`](visitOverlaps.md) and [`visitPointHits`](visitPointHits.md) for the narrow-phase visitors, [`visitRayHits`](visitRayHits.md) for the clipping ray visitor, and [`createQueryIndex`](createQueryIndex.md) for the captured counterpart.

[`queryAabb`](queryAabb.md) · [`visitOverlaps`](visitOverlaps.md) · [`visitPointHits`](visitPointHits.md) · [`visitRayHits`](visitRayHits.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L567`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L567)

<!-- END GENERATED -->
