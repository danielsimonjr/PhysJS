[PhysJS Reference](../../index.md) / [Collision](index.md) / pointQuery

# pointQuery

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:532`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L532)

**Usage**

```ts
pointQuery(world, point, filter?)
```

`pointQuery(world, point, filter?)` returns the handles of every live collider whose solid contains `point` (boundary included), in ascending collider-handle order; it reports containment through the same narrowphase gap that `findContacts` and `overlap` use, with the point entering as a radius-0 core.

## Import

```ts
import { pointQuery } from '@danielsimonjr/physjs';
```

## Details

- A collider is reported when its surface gap to the point, `separation` in metres, satisfies `separation <= 0`: positive means clear of the solid, zero sits exactly on the boundary and negative means the point is inside. The test runs over live colliders in creation order and the returned array is fresh, sorted by ascending collider handle.
- `point` is a world point, read by `readWorldVector`: `[x, y, z]` in a 3-D world, `[x, y]` in a 2-D world (the plane `z = 0` of the same engine). A plain array or a typed array such as `Float64Array` both work. A value with the wrong length or a non-array value throws `TypeError: point must be an array of N numbers`, and a non-finite component throws `RangeError: point[i] must be a finite number`.
- Candidates come from the `QueryFilter`: `flags` (a bitmask of `QueryFilterFlags` — `EXCLUDE_FIXED` 1, `EXCLUDE_KINEMATIC` 2, `EXCLUDE_DYNAMIC` 4, `EXCLUDE_SENSORS` 8, `EXCLUDE_SOLIDS` 16, with `ONLY_DYNAMIC` 3, `ONLY_KINEMATIC` 5 and `ONLY_FIXED` 6 as composites, validated as an integer from 0 to 0x1f or `RangeError: flags contains an invalid mask`), `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate(handle, record)`. Sensor colliders are included by default; disabled colliders and colliders on disabled bodies never count.
- For a half-space collider the point counts as contained whenever `n · (point - origin) <= 0` — the closed solid side, plane included; a point strictly on the open side does not count.
- Containment is exact where the arithmetic is. Spheres, circles, capsules and segments close over an analytic core, so a point exactly on those surfaces reports with separation exactly 0; a point exactly on the face of a polytope shape (box, rectangle, polygon, convex mesh) runs through GJK, so inclusion there holds only within narrowphase rounding.
- The point probe bypasses the one-sided chain corner rule (`acceptChainContact`) that `overlap` applies to placed shapes: at a shared link endpoint, every collider whose solid contains the point is reported instead of settling corner ownership between adjacent one-sided segments.
- Companions: `visitPointHits` streams the same sequence of `(collider, body)` hits with the visitor protocol, returning `{ visited, stopped }`; `createQueryIndex(world).pointQuery` reproduces the results but reads the index, so it needs `refresh()` after geometry edits; `projectPoint` reports the nearest point with an `inside` flag that agrees with this query; `overlap` is the same search with a placed shape in place of the point.
- The call reads the scene only and mutates nothing; no `step` is needed before querying a freshly built world.

### TypeScript signatures

```ts
function pointQuery(world: World, point: NumericInput, filter?: QueryFilter): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, pointQuery, projectPoint, setBodyEnabled, setColliderEnabled, visitPointHits } from '@danielsimonjr/physjs';
```

### Basic Examples

A sphere and a box in a 3-D world: points inside each are reported by handle; a point clear of both is not.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const ball = addBody(world, { type: 'static', position: [5, 0, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const block = addBody(world, { type: 'static', position: [0, 0, 5] });
addCollider(world, block, { shape: { type: 'box', halfExtents: [2, 1, 1] }, density: 1 });
console.log(JSON.stringify(pointQuery(world, [5.7, 0, 0])));
console.log(JSON.stringify(pointQuery(world, [6, 0, 0])));
console.log(JSON.stringify(pointQuery(world, [1, 0.5, 5.5])));
console.log(JSON.stringify(pointQuery(world, [2.5, 1.5, 6.5])));
```
**Out[1]=**
```text
[1]
[1]
[2]
[]
```

In a 2-D world the point is `[x, y]`, and a point exactly 1 m from a unit circle centre sits on the boundary and reports.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const wall = addBody(world, { type: 'static' });
addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [2, 1] }, density: 1 });
const ball = addBody(world, { type: 'static', position: [5, 0] });
addCollider(world, ball, { shape: { type: 'circle', radius: 1 }, density: 1 });
console.log(JSON.stringify(pointQuery(world, [1, 0.5])));
console.log(JSON.stringify(pointQuery(world, [3, 0])));
console.log(JSON.stringify(pointQuery(world, [5, 1])));
console.log(JSON.stringify(pointQuery(world, [5, 1.2])));
```
**Out[2]=**
```text
[1]
[]
[2]
[]
```

### Scope

`visitPointHits` streams the same hits until the visitor returns false, and reports how far it got.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const anchor = addBody(world, { type: 'static' });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 2 }, density: 1 });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const seen = [];
const visit = visitPointHits(world, [0.5, 0, 0], (collider) => {
  seen.push(collider);
  return true;
});
console.log(JSON.stringify(seen));
console.log(JSON.stringify(visit));
console.log(JSON.stringify(visitPointHits(world, [0.5, 0, 0], () => false)));
console.log(JSON.stringify(visitPointHits(world, [9, 9, 9], () => false)));
```
**Out[3]=**
```text
[1,2]
{"visited":2,"stopped":false}
{"visited":1,"stopped":true}
{"visited":0,"stopped":false}
```

Sensors count by default; `excludeSensors` or the `EXCLUDE_SENSORS` flag (8) removes them.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const solid = addBody(world, { type: 'static' });
addCollider(world, solid, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const zone = addBody(world, { type: 'static' });
addCollider(world, zone, { shape: { type: 'sphere', radius: 1 }, density: 1, sensor: true });
console.log(JSON.stringify(pointQuery(world, [0, 0, 0])));
console.log(JSON.stringify(pointQuery(world, [0, 0, 0], { excludeSensors: true })));
```
**Out[4]=**
```text
[1,2]
[1]
```

Body-type `flags` select which body classes the search sees; `EXCLUDE_FIXED` (1) drops static bodies.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const fixed = addBody(world, { type: 'static' });
addCollider(world, fixed, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const moving = addBody(world, { type: 'dynamic', mass: 1 });
addCollider(world, moving, { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(pointQuery(world, [0, 0, 0])));
console.log(JSON.stringify(pointQuery(world, [0, 0, 0], { flags: 1 })));
```
**Out[5]=**
```text
[1,2]
[2]
```

### Properties and Relations

`projectPoint` agrees: an interior point has `distance` 0 and `inside` true, and an exterior point keeps the same distance and outward normal the containment test used.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const anchor = addBody(world, { type: 'static' });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(projectPoint(world, [0.5, 0, 0])));
console.log(JSON.stringify(projectPoint(world, [1.5, 0, 0])));
```
**Out[6]=**
```text
{"collider":1,"body":0,"distance":0,"inside":true,"point":[0.5,0,0],"normal":[0,0,0]}
{"collider":1,"body":0,"distance":0.5,"inside":false,"point":[1,0,0],"normal":[1,0,0]}
```

Disabling the owning body or the collider itself removes it from the search; re-enabling restores it.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const holder = addBody(world, { type: 'static' });
const hit = addCollider(world, holder, { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(pointQuery(world, [0, 0, 0])));
setBodyEnabled(world, holder, false);
console.log(JSON.stringify(pointQuery(world, [0, 0, 0])));
setBodyEnabled(world, holder, true);
setColliderEnabled(world, hit, false);
console.log(JSON.stringify(pointQuery(world, [0, 0, 0])));
```
**Out[7]=**
```text
[1]
[]
[]
```

### Possible Issues

A wrong point shape, a non-finite component and an out-of-range `flags` mask each throw with the offending input named.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const flat = createWorld({ dims: 2 });
const attempt = (w, point, filter) => {
  try {
    pointQuery(w, point, filter);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(world, [0, 0]);
attempt(world, [0, NaN, 0]);
attempt(world, null, { flags: 1.2 });
attempt(world, [0, 0, 0], { flags: 1.2 });
attempt(flat, [0, 0, 0]);
```
**Out[8]=**
```text
TypeError: point must be an array of 3 numbers; got [0,0]
RangeError: point[1] must be a finite number; got NaN
TypeError: point must be an array of 3 numbers; got null
RangeError: flags contains an invalid mask
TypeError: point must be an array of 2 numbers; got [0,0,0]
```

`visitPointHits` checks the visitor before the search: a non-function throws even on an empty scene.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
const holder = addBody(world, { type: 'static' });
addCollider(world, holder, { shape: { type: 'sphere', radius: 1 }, density: 1 });
try {
  visitPointHits(world, [0, 0, 0], null);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
TypeError: visitor must be a function
```

## See Also

See [`visitPointHits`](visitPointHits.md) for the streaming form of this query, [`overlap`](overlap.md) for the placed-shape variant, [`projectPoint`](projectPoint.md) for the nearest point with an `inside` flag, [`queryAabb`](queryAabb.md) for the broadphase box test, and [`createQueryIndex`](createQueryIndex.md) for the indexed wrapper.

[`visitPointHits`](visitPointHits.md) · [`overlap`](overlap.md) · [`projectPoint`](projectPoint.md) · [`queryAabb`](queryAabb.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L532`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L532)

<!-- END GENERATED -->
