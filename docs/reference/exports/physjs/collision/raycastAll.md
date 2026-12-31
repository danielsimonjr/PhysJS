[PhysJS Reference](../../index.md) / [Collision](index.md) / raycastAll

# raycastAll

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:115`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L115)

**Usage**

```ts
raycastAll(world, origin, direction, maxDistance?, filter?)
```

`raycastAll(world, origin, direction, maxDistance?, filter?)` returns every `SceneRayHit` — `{ collider, body, distance, point, normal }` — hit by the ray from `origin` along `direction` within `maxDistance` metres, sorted by `distance` then collider handle; a ray starting inside a collider hits it at distance 0 with the normal `-direction`, and `solid: false` finds exits with normals facing the ray origin.

## Import

```ts
import { raycastAll } from '@danielsimonjr/physjs';
```

## Details

- `origin` and `direction` are read as coordinate triples in a 3-D world and pairs in a 2-D world (plain arrays and typed arrays such as `Float64Array` both work). A wrong length throws `TypeError: origin must be an array of 3 numbers; got ...` (label `origin` or `direction`), and a zero `direction` throws `RangeError: direction must not be the zero vector`.
- `direction` need not be unit length: the ray scales it to a unit vector (rescaling extreme magnitudes to avoid overflow) while `hit.distance` stays Euclidean; a direction whose norm is not finite throws `RangeError: direction must have finite length`.
- `maxDistance` is an upper bound in metres along the unit direction, defaults to `Infinity`, and admits a hit at exactly the limit. `NaN`, `0`, `-1` and `-Infinity` each throw `RangeError: maxDistance must be a number > 0 (Infinity allowed); got ...`.
- The scan visits colliders in collider-handle (creation) order through the same kernels and narrowphase as `findContacts`, collecting every entry hit, and the result is sorted by `distance` first and collider handle second, so a nearer collider with a higher handle reports before a farther one created earlier. `raycast` equals `raycastAll(world, origin, direction, maxDistance, filter)[0]`, so on a tie for nearest the lower handle wins.
- Handles start at 0 for bodies and 1 for colliders; the hit's `body` field is the handle of the collider's owning body.
- A ray starting inside or on the boundary of a collider hits it at distance 0 with the normal `-direction`. With `solid: false` the ray finds the exit surface instead, with the normal facing the ray origin; `skipInitial: true` drops distance-zero hits, while positive exit distances from `solid: false` are retained.
- Each hit carries the collider handle, the owning `body` handle, the `distance` in metres, and stored `point` and `normal` triples (three components, `z = 0` in 2-D worlds); `features: true` appends the local `feature` and `localPoint`.
- `filter` is a `RayOptions` object: the `QueryFilter` fields `flags`, `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate(handle, record)` select candidates (sensors are included unless excluded; disabled colliders and colliders on disabled bodies never report), and the surface options `features`, `solid`, `rayConvention` and `skipInitial` shape the sweep. Throws `TypeError` for a non-boolean `features`, `solid` or `skipInitial` and `RangeError: invalid rayConvention` for anything other than `'physjs' | 'rapier'`.
- `rayConvention: 'rapier'` matches Rapier on boxes, balls and capsules: box faces get Rapier's face ids (positive ids start at 3), a solid interior box hit reports the zero normal, and a solid interior ball hit reports the radial normal toward the centre.
- Companions: `raycast` for the nearest hit only, `visitRayHits` for the finite-segment visitor that can ignore, stop or shorten the search, `castRayOnShape` for a single shape, and `createQueryIndex(world).raycastAll` for the captured wrapper (re-run `index.refresh()` after the scene changes). The call reads the scene and mutates nothing; no `step` is needed before querying a freshly built world. A miss returns the empty array, not `undefined`.

### TypeScript signatures

```ts
function raycastAll(world: World, origin: NumericInput, direction: NumericInput, maxDistance?: number, filter?: RayOptions): SceneRayHit[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, raycast, raycastAll } from '@danielsimonjr/physjs';
```

### Basic Examples

Two spheres along the ray: every entry hit is returned, sorted by distance.

**In[1]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(raycastAll(world, [0, 0, 0], [1, 0, 0]).map((h) => ({ collider: h.collider, body: h.body, distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r) }))));
```
**Out[1]=**
```text
[{"collider":1,"body":0,"distance":1,"point":[1,0,0],"normal":[-1,0,0]},{"collider":2,"body":1,"distance":3,"point":[3,0,0],"normal":[-1,0,0]}]
```

`maxDistance` is inclusive: a 3 m bound keeps the entry hit at exactly 3 m, a 2.5 m bound drops it.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(raycastAll(world, [0, 0, 0], [1, 0, 0], 3).map((h) => h.collider)));
console.log(JSON.stringify(raycastAll(world, [0, 0, 0], [1, 0, 0], 2.5).map((h) => h.collider)));
```
**Out[2]=**
```text
[1,2]
[1]
```

`features: true` appends the local `feature` and `localPoint`; with `rayConvention: 'rapier'` the box's top face reports Rapier's face id 4.

**In[3]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
const hits = raycastAll(world, [0, 10, 0], [0, -1, 0], Infinity, { features: true, rayConvention: 'rapier' });
console.log(JSON.stringify(hits.map((h) => ({ collider: h.collider, body: h.body, distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r), feature: h.feature, localPoint: h.localPoint }))));
```
**Out[3]=**
```text
[{"collider":1,"body":0,"distance":9,"point":[0,1,0],"normal":[0,1,0],"feature":{"type":"face","id":4},"localPoint":[0,1,0]}]
```

### Scope

Sorting is by distance first: collider 2 created later is nearer, so it reports first and `raycast` equals the first element.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(raycastAll(world, [0, 0, 0], [1, 0, 0]).map((h) => h.collider)));
console.log(String(raycast(world, [0, 0, 0], [1, 0, 0])?.collider));
```
**Out[4]=**
```text
[2,1]
2
```

A 2-D world takes `[x, y]` inputs; sensors report by default, and `excludeSensors` drops the sensor wall.

**In[5]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
const wall = (x, sensor = false) =>
  addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape: { type: 'rectangle', halfExtents: [0.1, 5] }, density: 1, sensor });
wall(4);
wall(2);
wall(1, true);
console.log(JSON.stringify(raycastAll(world, [0, 0], [1, 0]).map((h) => ({ collider: h.collider, distance: r(h.distance) }))));
console.log(JSON.stringify(raycastAll(world, [0, 0], [1, 0], Infinity, { excludeSensors: true }).map((h) => h.collider)));
```
**Out[5]=**
```text
[{"collider":3,"distance":0.9},{"collider":2,"distance":1.9},{"collider":1,"distance":3.9}]
[2,1]
```

Equal distances tie-break by collider handle: two concentric spheres report the same 1 m entry once per collider, lower handle first.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(raycastAll(world, [0, 0, 0], [1, 0, 0]).map((h) => ({ collider: h.collider, distance: h.distance }))));
```
**Out[6]=**
```text
[{"collider":1,"distance":1},{"collider":2,"distance":1}]
```

### Properties and Relations

An interior origin hits at distance 0 with the normal `-direction`; `skipInitial: true` drops it, and `solid: false` reports the 1 m exit instead.

**In[7]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const inside = raycastAll(world, [0, 0, 0], [1, 0, 0]);
console.log(JSON.stringify(inside.map((h) => ({ collider: h.collider, body: h.body, distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r) }))));
console.log(JSON.stringify(raycastAll(world, [0, 0, 0], [1, 0, 0], Infinity, { skipInitial: true })));
console.log(JSON.stringify(raycastAll(world, [0, 0, 0], [1, 0, 0], Infinity, { solid: false }).map((h) => ({ collider: h.collider, distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r) }))));
```
**Out[7]=**
```text
[{"collider":1,"body":0,"distance":0,"point":[0,0,0],"normal":[-1,0,0]}]
[]
[{"collider":1,"distance":1,"point":[1,0,0],"normal":[-1,0,0]}]
```

`types` and `predicate` narrow the candidate set like every spatial query: dropping the static sphere leaves only the dynamic one.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const staticBody = addBody(world, { type: 'static', position: [2, 0, 0] });
const near = addCollider(world, staticBody, { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'dynamic', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(raycastAll(world, [0, 0, 0], [1, 0, 0]).map((h) => h.collider)));
console.log(JSON.stringify(raycastAll(world, [0, 0, 0], [1, 0, 0], Infinity, { types: ['dynamic'] }).map((h) => h.collider)));
console.log(JSON.stringify(raycastAll(world, [0, 0, 0], [1, 0, 0], Infinity, { predicate: (handle) => handle !== near }).map((h) => h.collider)));
```
**Out[8]=**
```text
[1,2]
[2]
[2]
```

### Possible Issues

A miss returns the empty array — not the `undefined` that `raycast` reports.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const misses = raycastAll(world, [0, 5, 0], [1, 0, 0]);
console.log(JSON.stringify(misses), Array.isArray(misses));
console.log(String(raycast(world, [0, 5, 0], [1, 0, 0])));
```
**Out[9]=**
```text
[] true
undefined
```

Option types are checked before the vectors, and the direction, `maxDistance` and vector lengths carry their own rules.

**In[10]:=**
```ts
const world = createWorld({ dims: 3 });
const attempt = (origin, direction, maxDistance, filter) => {
  try {
    raycastAll(world, origin, direction, maxDistance, filter);
    console.log('ok');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([0, 2, 0], [0, 0, 0]);
attempt([0, 2, 0], [0, -1, 0], 0);
attempt([0, 2, 0], [0, -1, 0], Number.NaN);
attempt([0, 2, 0], [0, -1, 0], Infinity, { features: 1 });
attempt([0, 2, 0], [0, -1, 0], Infinity, { solid: 1 });
attempt([0, 2, 0], [0, -1, 0], Infinity, { skipInitial: 'yes' });
attempt([0, 2, 0], [0, -1, 0], Infinity, { rayConvention: 'none' });
attempt([0, 2], [0, -1, 0]);
```
**Out[10]=**
```text
RangeError: direction must not be the zero vector
RangeError: maxDistance must be a number > 0 (Infinity allowed); got 0
RangeError: maxDistance must be a number > 0 (Infinity allowed); got NaN
TypeError: features must be boolean
TypeError: solid must be boolean
TypeError: skipInitial must be boolean
RangeError: invalid rayConvention
TypeError: origin must be an array of 3 numbers; got [0,2]
```

## See Also

Use [`raycast`](raycast.md) for the nearest hit only, [`visitRayHits`](visitRayHits.md) for a finite-segment visitor, [`castRayOnShape`](castRayOnShape.md) for a single shape, and [`createQueryIndex`](createQueryIndex.md) for the captured wrapper.

[`raycast`](raycast.md) · [`visitRayHits`](visitRayHits.md) · [`castRayOnShape`](castRayOnShape.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L115`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L115)

<!-- END GENERATED -->
