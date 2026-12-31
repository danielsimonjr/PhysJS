[PhysJS Reference](../../index.md) / [Collision](index.md) / visitRayHits

# visitRayHits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:173`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L173)

**Usage**

```ts
visitRayHits(world, origin, translation, visitor, filter?)
```

`visitRayHits(world, origin, translation, visitor, filter?)` visits every collider the finite segment from `origin` of length `|translation|` metres hits, calling `visitor` with each `RayCastHit` in collider-handle order and returning `{ visited, accepted, maxFraction, stopped }`. The visitor returns -1 to ignore a hit, 0 to stop, or a fraction in [0, 1] to continue while clamping the remaining search.

## Import

```ts
import { visitRayHits } from '@danielsimonjr/physjs';
```

## Details

- The segment runs from `origin` along the direction of `translation` for its full Euclidean length; the translation vector is normalized internally, so it need not be unit length. Each hit is a `RayCastHit`: the `SceneRayHit` fields `collider`, `body`, `distance`, `point`, `normal` plus `fraction = distance / span`, where `span` is `|translation|` in metres, so `fraction * |translation|` recovers the hit distance. A zero `translation` throws `RangeError: direction must not be the zero vector`.
- Hits are reported in collider-handle (creation) order, not distance order, and each collider reports at most its first hit; use `raycastAll` when results must be sorted by `distance` then handle.
- The visitor must be a function (`TypeError` otherwise) and return -1, 0 or a finite fraction in [0, 1]; any other value throws `RangeError: visitor must return -1 or a fraction in [0, 1]` at that callback. An exception thrown inside the visitor propagates and aborts the query.
- `visited` counts every callback, including ignored (-1) hits; `accepted` counts callbacks that did not return -1, including a terminating hit; `stopped` is true only when a callback returned 0; `maxFraction` is the smallest accepted response, starting at 1 and ending at 0 after a stop.
- A returned fraction `f` shortens the remaining search to `f * span` metres: later colliders are first pruned by their bounding boxes against that bound, so a nearer collider later in handle order still reports, and returning the reported fraction of the current hit preserves the exact tie by clamping to that hit's distance.
- `filter` is a `RayOptions` object: the `QueryFilter` fields `flags`, `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate(handle, record)` select candidates (sensors are included unless excluded), and the surface options `features`, `solid`, `rayConvention` and `skipInitial` shape each hit. `skipInitial: true` drops fraction-0 hits from a ray that starts inside a collider; `solid: false` finds the exit surface with the normal facing the ray origin.
- The query reads the live world and mutates nothing — no `step` is needed on a freshly built world — and the scene must stay fixed until the visit returns. Extreme segment lengths rescale internally, so a translation such as `[1e200, 0, 0]` still reports exact fractions without overflow.
- Companions: `raycast` and `raycastAll` for sorted arrays with a distance cap, `visitShapeHits` for the same callback contract on a swept shape, `visitOverlaps`, `visitPointHits` and `visitAabb` for the boolean overlap visitors, and `createQueryIndex(world).visitRayHits` for the captured wrapper (call `index.refresh()` after the scene changes).

### TypeScript signatures

```ts
function visitRayHits(world: World, origin: NumericInput, translation: NumericInput, visitor: (hit: RayCastHit) => number, filter?: RayOptions): CastVisit
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, raycastAll, visitRayHits } from '@danielsimonjr/physjs';
```

### Basic Examples

Two spheres along the segment: every hit is visited in collider order, each carrying a `fraction` of the full translation.

**In[1]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const hits = [];
const visit = visitRayHits(world, [0, 0, 0], [5, 0, 0], (h) => { hits.push(h); return 1; });
console.log(JSON.stringify(hits.map((h) => ({ collider: h.collider, body: h.body, distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r), fraction: r(h.fraction) }))));
console.log(JSON.stringify(visit));
```
**Out[1]=**
```text
[{"collider":1,"body":0,"distance":1,"point":[1,0,0],"normal":[-1,0,0],"fraction":0.2},{"collider":2,"body":1,"distance":3,"point":[3,0,0],"normal":[-1,0,0],"fraction":0.6}]
{"visited":2,"accepted":2,"maxFraction":1,"stopped":false}
```

Returning 0 stops the visit at the current hit: exactly one callback, `stopped: true`, `maxFraction: 0`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(visitRayHits(world, [0, 0, 0], [5, 0, 0], () => 0)));
```
**Out[2]=**
```text
{"visited":1,"accepted":1,"maxFraction":0,"stopped":true}
```

Returning a hit's own `fraction` clamps the remaining search to that hit; farther colliders are never visited.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(visitRayHits(world, [0, 0, 0], [5, 0, 0], (h) => h.fraction)));
```
**Out[3]=**
```text
{"visited":1,"accepted":1,"maxFraction":0.2,"stopped":false}
```

### Scope

A 2-D world takes `[x, y]` inputs; the hit triple still carries `z = 0`.

**In[4]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0] }), { shape: { type: 'rectangle', halfExtents: [0.5, 1] }, density: 1 });
const hits = [];
visitRayHits(world, [0, 0], [5, 0], (h) => { hits.push(h); return 1; });
console.log(JSON.stringify(hits.map((h) => ({ collider: h.collider, body: h.body, distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r), fraction: r(h.fraction) }))));
```
**Out[4]=**
```text
[{"collider":1,"body":0,"distance":1.5,"point":[1.5,0,0],"normal":[-1,0,0],"fraction":0.3}]
```

An origin inside the collider gives a fraction-0 hit with the normal `-translation`; `skipInitial: true` drops it and `solid: false` reports the exit instead.

**In[5]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const collect = (filter) => {
  const hits = [];
  const visit = visitRayHits(world, [0, 0, 0], [5, 0, 0], (h) => { hits.push(h); return 1; }, filter);
  console.log(JSON.stringify(hits.map((h) => ({ distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r), fraction: r(h.fraction) }))) + ' ' + JSON.stringify(visit));
};
collect(undefined);
collect({ skipInitial: true });
collect({ solid: false });
```
**Out[5]=**
```text
[{"distance":0,"point":[0,0,0],"normal":[-1,0,0],"fraction":0}] {"visited":1,"accepted":1,"maxFraction":1,"stopped":false}
[] {"visited":0,"accepted":0,"maxFraction":1,"stopped":false}
[{"distance":1,"point":[1,0,0],"normal":[-1,0,0],"fraction":0.2}] {"visited":1,"accepted":1,"maxFraction":1,"stopped":false}
```

The visit follows collider-handle order, not distance order: the sphere created first but hit later reports first, while `raycastAll` sorts by distance.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const seen = [];
const visit = visitRayHits(world, [0, 0, 0], [6, 0, 0], (h) => { seen.push(h.collider); return 1; });
console.log(JSON.stringify(seen), JSON.stringify(visit));
console.log(JSON.stringify(raycastAll(world, [0, 0, 0], [1, 0, 0]).map((h) => h.collider)));
```
**Out[6]=**
```text
[1,2] {"visited":2,"accepted":2,"maxFraction":1,"stopped":false}
[2,1]
```

### Properties and Relations

A returned fraction shortens the search, but a nearer collider later in handle order still reports: returning the first hit's 0.5 clips 3 m of the segment while the 1 m hit survives, so `maxFraction` drops to 1/6.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(visitRayHits(world, [0, 0, 0], [6, 0, 0], (h) => h.fraction)));
```
**Out[7]=**
```text
{"visited":2,"accepted":2,"maxFraction":0.16666666666666666,"stopped":false}
```

Fractions survive extreme segment lengths: a `[1e200, 0, 0]` translation rescales internally, and `maxFraction * |translation|` recovers the hit distance exactly.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const translation = [1e200, 0, 0];
const visit = visitRayHits(world, [0, 0, 0], translation, (h) => h.fraction);
console.log(visit.visited, visit.maxFraction * translation[0]);
```
**Out[8]=**
```text
1 1
```

Filters narrow the candidate set like every spatial query: `types: ['dynamic']` leaves only the dynamic sphere, and its visit is otherwise identical.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'dynamic', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const seen = [];
const visit = visitRayHits(world, [0, 0, 0], [6, 0, 0], (h) => { seen.push(h.collider); return 1; }, { types: ['dynamic'] });
console.log(JSON.stringify(seen), JSON.stringify(visit));
```
**Out[9]=**
```text
[2] {"visited":1,"accepted":1,"maxFraction":1,"stopped":false}
```

### Possible Issues

The callback return value is validated at each hit, and a non-function visitor or a zero-length translation is rejected up front.

**In[10]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const attempt = (translation, visitor) => {
  try {
    visitRayHits(world, [0, 0, 0], translation, visitor);
    console.log('ok');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([0, 0, 0], () => 1);
attempt([5, 0, 0], () => -0.5);
attempt([5, 0, 0], () => 1.01);
attempt([5, 0, 0], () => NaN);
attempt([5, 0, 0], null);
```
**Out[10]=**
```text
RangeError: direction must not be the zero vector
RangeError: visitor must return -1 or a fraction in [0, 1]
RangeError: visitor must return -1 or a fraction in [0, 1]
RangeError: visitor must return -1 or a fraction in [0, 1]
TypeError: visitor must be a function
```

An exception thrown inside the visitor is not caught: it aborts the visit and propagates to the caller.

**In[11]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
try {
  visitRayHits(world, [0, 0, 0], [5, 0, 0], () => {
    throw new Error('callback failed');
  });
} catch (e) {
  console.log(e.message);
}
```
**Out[11]=**
```text
callback failed
```

## See Also

Use [`raycast`](raycast.md) and [`raycastAll`](raycastAll.md) for sorted arrays with a distance cap, [`visitShapeHits`](visitShapeHits.md) for the same callback contract on a swept shape, [`castRayOnShape`](castRayOnShape.md) for a single shape, and [`createQueryIndex`](createQueryIndex.md) for the captured wrapper.

[`raycast`](raycast.md) · [`raycastAll`](raycastAll.md) · [`visitShapeHits`](visitShapeHits.md) · [`castRayOnShape`](castRayOnShape.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L173`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L173)

<!-- END GENERATED -->
