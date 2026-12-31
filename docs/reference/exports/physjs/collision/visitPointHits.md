[PhysJS Reference](../../index.md) / [Collision](index.md) / visitPointHits

# visitPointHits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:541`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L541)

**Usage**

```ts
visitPointHits(world, point, visitor, filter?)
```

`visitPointHits(world, point, visitor, filter?)` feeds every live collider whose solid contains `point` (boundary included) to `visitor(collider, body)` one at a time in ascending collider-handle order, until the visitor returns false or the search ends, and returns `{ visited, stopped }`; it runs the same containment test as `pointQuery`, but streams lazily so an early return skips the rest of the scan.

## Import

```ts
import { visitPointHits } from '@danielsimonjr/physjs';
```

## Details

- The visitor signature is `(collider: ColliderHandle, body: BodyHandle) => boolean`. Return `true` to continue with the next collider, `false` to stop. The returned `OverlapVisit` counts every collider passed to the visitor in `visited` (including the one where the visitor stopped) and sets `stopped` to `true` only if the visitor ended the search with `false`; a point inside nothing yields `{ visited: 0, stopped: false }.
- The visitor must be a function and must return a boolean. A non-function throws `TypeError: visitor must be a function` before the search starts, and a non-boolean return throws `TypeError: overlap visitor must return a boolean` at that hit. Both checks run without `step`, so a freshly built world can be queried directly.
- Containment matches `pointQuery` exactly: the point enters the narrowphase as a radius-0 core and a collider reports when the surface gap `separation` in metres satisfies `separation <= 0` — 0 sits on the boundary, negative means the point is inside. Colliders are offered in ascending handle (creation) order; the generator yields each match lazily, so a visitor that returns `false` after the first hit ends the world scan there and later colliders are never tested. The query reads the scene and mutates nothing.
- `point` is a world point, read by `readWorldVector`: `[x, y, z]` in a 3-D world, `[x, y]` in a 2-D world. A plain array or a typed array such as `Float64Array` both work. A value with the wrong length or a non-array value throws `TypeError: point must be an array of N numbers`, and a non-finite component throws `RangeError: point[i] must be a finite number`.
- Candidates come from the `QueryFilter`: `flags` (a bitmask of `QueryFilterFlags` — `EXCLUDE_FIXED` 1, `EXCLUDE_KINEMATIC` 2, `EXCLUDE_DYNAMIC` 4, `EXCLUDE_SENSORS` 8, `EXCLUDE_SOLIDS` 16, with composite `ONLY_*` masks, validated as an integer from 0 to 0x1f or `RangeError: flags contains an invalid mask`), `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate(handle, record)`. Sensor colliders are included by default; disabled colliders and colliders on disabled bodies are never visited.
- For a half-space collider the point counts as contained whenever `n · (point - origin) <= 0` — the closed solid side, plane included. Like `pointQuery`, this search bypasses the one-sided chain corner rule (`acceptChainContact`) that `overlap` applies to placed shapes: at a shared link endpoint every collider whose solid contains the point is visited.
- Companions: `pointQuery` collects the same hits into a handle array; `createQueryIndex(world).visitPointHits(point, visitor, filter)` runs the same visitor protocol over an indexed snapshot of the scene and needs `refresh()` after geometry edits; `visitOverlaps` streams placed-shape overlaps and `visitAabb` streams broadphase box matches with the same visitor and return value.

### TypeScript signatures

```ts
function visitPointHits(world: World, point: NumericInput, visitor: OverlapVisitor, filter?: QueryFilter): OverlapVisit
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createQueryIndex, createWorld, pointQuery, setBodyEnabled, visitPointHits } from '@danielsimonjr/physjs';
```

### Basic Examples

A sphere and a box in a 3-D world: the visitor receives the collider and its body for each containing point; a point clear of both visits nothing.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const ball = addBody(world, { type: 'static', position: [5, 0, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const block = addBody(world, { type: 'static', position: [0, 0, 5] });
addCollider(world, block, { shape: { type: 'box', halfExtents: [2, 1, 1] }, density: 1 });
const seen = [];
const visit = visitPointHits(world, [5.7, 0, 0], (collider, body) => {
  seen.push([collider, body]);
  return true;
});
console.log(JSON.stringify(seen));
console.log(JSON.stringify(visit));
console.log(JSON.stringify(visitPointHits(world, [1, 0.5, 5.5], () => true)));
console.log(JSON.stringify(visitPointHits(world, [2.5, 1.5, 6.5], () => true)));
```
**Out[1]=**
```text
[[1,0]]
{"visited":1,"stopped":false}
{"visited":1,"stopped":false}
{"visited":0,"stopped":false}
```

In a 2-D world the point is `[x, y]`, nested solids each contribute a visit, and a point exactly 1 m from a circle centre sits on the boundary and visits.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const anchor = addBody(world, { type: 'static' });
addCollider(world, anchor, { shape: { type: 'circle', radius: 2 }, density: 1 });
addCollider(world, anchor, { shape: { type: 'circle', radius: 1 }, density: 1 });
const outer = addBody(world, { type: 'static', position: [5, 0] });
addCollider(world, outer, { shape: { type: 'circle', radius: 1 }, density: 1 });
console.log(JSON.stringify(visitPointHits(world, [0.5, 0], () => true)));
console.log(JSON.stringify(visitPointHits(world, [1.5, 0], () => true)));
console.log(JSON.stringify(visitPointHits(world, [5, 1], () => true)));
console.log(JSON.stringify(visitPointHits(world, [5, 1.2], () => true)));
```
**Out[2]=**
```text
{"visited":2,"stopped":false}
{"visited":1,"stopped":false}
{"visited":1,"stopped":false}
{"visited":0,"stopped":false}
```

### Scope

Returning `false` stops after the current collider: `stopped` becomes true, `visited` counts only the hits delivered, and nothing after the stop is scanned.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const anchor = addBody(world, { type: 'static' });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 2 }, density: 1 });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const seen = [];
const stopped = visitPointHits(world, [0.5, 0, 0], (collider) => {
  seen.push(collider);
  return false;
});
console.log(JSON.stringify(seen));
console.log(JSON.stringify(stopped));
console.log(JSON.stringify(visitPointHits(world, [3, 3, 3], () => false)));
```
**Out[3]=**
```text
[1]
{"visited":1,"stopped":true}
{"visited":0,"stopped":false}
```

Sensors count by default; `excludeSensors: true` removes them from the visit.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const solid = addBody(world, { type: 'static' });
addCollider(world, solid, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const zone = addBody(world, { type: 'static' });
addCollider(world, zone, { shape: { type: 'sphere', radius: 1 }, density: 1, sensor: true });
console.log(JSON.stringify(visitPointHits(world, [0, 0, 0], () => true)));
console.log(JSON.stringify(visitPointHits(world, [0, 0, 0], () => true, { excludeSensors: true })));
```
**Out[4]=**
```text
{"visited":2,"stopped":false}
{"visited":1,"stopped":false}
```

`createQueryIndex` wraps the same visitor over an indexed snapshot of the scene.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const anchor = addBody(world, { type: 'static' });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const index = createQueryIndex(world);
console.log(JSON.stringify(index.visitPointHits([0.5, 0, 0], () => true)));
console.log(JSON.stringify(index.visitPointHits([9, 9, 9], () => false)));
```
**Out[5]=**
```text
{"visited":1,"stopped":false}
{"visited":0,"stopped":false}
```

### Properties and Relations

`pointQuery` returns the same handle set the visitor is offered, in the same handle order; `stopped` is false when the whole set is streamed.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const anchor = addBody(world, { type: 'static' });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 2 }, density: 1 });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(pointQuery(world, [0.5, 0, 0])));
const seen = [];
const visit = visitPointHits(world, [0.5, 0, 0], (collider) => {
  seen.push(collider);
  return true;
});
console.log(JSON.stringify(seen));
console.log(JSON.stringify(visit));
```
**Out[6]=**
```text
[1,2]
[1,2]
{"visited":2,"stopped":false}
```

Disabling the owning body removes its collider from the search; the visit then reports nothing.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const holder = addBody(world, { type: 'static' });
addCollider(world, holder, { shape: { type: 'sphere', radius: 1 }, density: 1 });
setBodyEnabled(world, holder, false);
console.log(JSON.stringify(visitPointHits(world, [0, 0, 0], () => true)));
```
**Out[7]=**
```text
{"visited":0,"stopped":false}
```

### Possible Issues

A non-boolean return and a non-function visitor each throw `TypeError`, the second before the point is even read.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const anchor = addBody(world, { type: 'static' });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 1 }, density: 1 });
try {
  visitPointHits(world, [0.5, 0, 0], () => 1);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  visitPointHits(world, [0.5, 0, 0], null);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
TypeError: overlap visitor must return a boolean
TypeError: visitor must be a function
```

A wrong point shape, a non-finite component and a point from the other dimensionality each throw with the offending input named.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
const flat = createWorld({ dims: 2 });
const attempt = (w, point) => {
  try {
    visitPointHits(w, point, () => true);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(world, [0, 0]);
attempt(world, [0, NaN, 0]);
attempt(flat, [0, 0, 0]);
```
**Out[9]=**
```text
TypeError: point must be an array of 3 numbers; got [0,0]
RangeError: point[1] must be a finite number; got NaN
TypeError: point must be an array of 2 numbers; got [0,0,0]
```

## See Also

See [`pointQuery`](pointQuery.md) for the collecting form of the same search, [`visitOverlaps`](visitOverlaps.md) for the placed-shape visitor, [`visitAabb`](visitAabb.md) for the broadphase visitor, [`overlap`](overlap.md) for the collecting placed-shape test, and [`createQueryIndex`](createQueryIndex.md) for the indexed wrapper.

[`pointQuery`](pointQuery.md) · [`visitOverlaps`](visitOverlaps.md) · [`visitAabb`](visitAabb.md) · [`overlap`](overlap.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L541`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L541)

<!-- END GENERATED -->
