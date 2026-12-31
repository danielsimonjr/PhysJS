[PhysJS Reference](../../index.md) / [Collision](index.md) / raycast

# raycast

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:104`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L104)

**Usage**

```ts
raycast(world, origin, direction, maxDistance?, filter?)
```

`raycast(world, origin, direction, maxDistance?, filter?)` returns the nearest `SceneRayHit` — `{ collider, body, distance, point, normal }` — hit by the ray from `origin` along `direction` within `maxDistance` metres, or `undefined`; a ray starting inside a collider hits it at distance 0 with the normal `-direction`, and `solid: false` finds the exit with a normal facing the ray origin.

## Import

```ts
import { raycast } from '@danielsimonjr/physjs';
```

## Details

- `origin` and `direction` are read through `readWorldVector`: `[x, y, z]` in a 3-D world, `[x, y]` in a 2-D world (the plane `z = 0` of the same engine); plain arrays and typed arrays such as `Float64Array` both work. A wrong length throws `TypeError: origin must be an array of 3 numbers; got [0,2]` (label `origin` or `direction`, the rejected array echoed back), and a zero `direction` throws `RangeError: direction must not be the zero vector`.
- `direction` need not be unit length: `normalizeRay` scales it to a unit vector (rescaling extreme magnitudes by powers of 10 to avoid overflow), and `hit.distance` is still Euclidean. A direction whose norm is not finite throws `RangeError: direction must have finite length`.
- `maxDistance` is an upper bound in metres along the unit direction and defaults to `Infinity`. It must pass the `positiveOrInfinite` rule, so `NaN`, `0`, `-1` and `-Infinity` each throw `RangeError: maxDistance must be a number > 0 (Infinity allowed); got ...`, and a bound that stops before any surface yields `undefined`.
- The scan visits colliders in collider-handle (creation) order through the same shape kernels and narrowphase as `findContacts`; each collider first passes a slab test (`rayAabb`) against its world-frame axis-aligned bounds. Body handles are 0-based (the first `addBody` reports `body: 0`) while collider handles start at 1. `raycastAll` returns every hit sorted by `distance`, then collider handle, and `raycast` is exactly `raycastAll(...)[0]`, so equal distances report the lower handle.
- A ray that starts inside or touches a collider reports it at distance 0 with the normal `-direction`, facing the ray origin. With `solid: false` the ray instead finds the exit surface through `exitRay`'s reversed-ray search, and the exit normal faces the ray origin. `skipInitial: true` drops distance-zero hits; positive exit distances from `solid: false` are retained. The hit `point` and `normal` are stored triples of three components, with `z = 0` in 2-D worlds.
- `filter` is a `RayOptions` object, validated before the scene is read: the `QueryFilter` fields `flags`, `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate(handle, record)` select candidates (disabled colliders and colliders on disabled bodies never report; sensors are included unless excluded), and the surface options `features` (appends the local `feature` and `localPoint`), `solid` and `rayConvention` shape the sweep. Wrong option types throw `TypeError: features must be boolean`, `TypeError: solid must be boolean` or `TypeError: skipInitial must be boolean`, and `rayConvention` other than `'physjs' | 'rapier'` throws `RangeError: invalid rayConvention`.
- `rayConvention: 'rapier'` changes box, ball and capsule results to the Rapier conventions: box faces use Rapier's face ids (positive ids start at 3, as in `{ type: 'face', id: 4 }` for a box's top face), and a solid interior hit on a box reports the zero normal `[0, 0, 0]` while a solid interior hit on a ball reports the unit normal pointing from the hit point toward the ball centre.
- Companions: `raycastAll` for every hit, `visitRayHits` for a finite segment with a visitor that can ignore, stop or shorten the search, `castRayOnShape` for a single shape, and `createQueryIndex(world).raycast` for the captured wrapper (re-run `index.refresh()` after scenes change). The call reads the scene only and mutates nothing; no `step` is needed before querying a freshly built world.

### TypeScript signatures

```ts
function raycast(world: World, origin: NumericInput, direction: NumericInput, maxDistance?: number, filter?: RayOptions): SceneRayHit | undefined
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, raycast, raycastAll, visitRayHits } from '@danielsimonjr/physjs';
```

### Basic Examples

A static box ground: the ray straight down hits the top face at 9 m with the outward normal.

**In[1]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
const hit = raycast(world, [0, 10, 0], [0, -1, 0]);
console.log(JSON.stringify({ ...hit, distance: r(hit.distance), point: hit.point.map(r), normal: hit.normal.map(r) }));
```
**Out[1]=**
```text
{"collider":1,"body":0,"distance":9,"point":[0,1,0],"normal":[0,1,0]}
```

The direction need not be unit length: a length-4 downward vector reports the same Euclidean distances and hit point.

**In[2]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
const hit = raycast(world, [0, 10, 0], [0, -4, 0]);
console.log(JSON.stringify({ ...hit, distance: r(hit.distance), point: hit.point.map(r), normal: hit.normal.map(r) }));
```
**Out[2]=**
```text
{"collider":1,"body":0,"distance":9,"point":[0,1,0],"normal":[0,1,0]}
```

`maxDistance` is Euclidean metres along the ray: a 6 m bound stops before a face 9 m down, and a ray offset in `x` still reaches the same top face.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
const first = raycast(world, [0, 10, 0], [0, -1, 0], 6);
const side = raycast(world, [3, 10, 0], [0, -1, 0]);
console.log(String(first));
console.log(side === undefined ? 'undefined' : +side.distance.toFixed(6));
```
**Out[3]=**
```text
undefined
9
```

### Scope

The `QueryFilter` fields narrow the search: `excludeCollider` removes the near sphere, so the ray reports the far one instead.

**In[4]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static', position: [5, 0, 0] });
const outer = addCollider(world, body, { shape: { type: 'sphere', radius: 2 }, density: 1 });
addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const shown = (h) => h && { ...h, distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r) };
console.log(JSON.stringify(shown(raycast(world, [0, 0, 0], [1, 0, 0]))));
console.log(JSON.stringify(shown(raycast(world, [0, 0, 0], [1, 0, 0], Infinity, { excludeCollider: outer }))));
```
**Out[4]=**
```text
{"collider":1,"body":0,"distance":3,"point":[3,0,0],"normal":[-1,0,0]}
{"collider":2,"body":0,"distance":4,"point":[4,0,0],"normal":[-1,0,0]}
```

In a 2-D world the inputs are `[x, y]`, while the reported `point` and `normal` keep three stored components with `z = 0`.

**In[5]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
const wall = addBody(world, { type: 'static' });
addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [2, 1] }, density: 1 });
const hit = raycast(world, [0, 3], [0, -1]);
console.log(JSON.stringify({ ...hit, distance: r(hit.distance), point: hit.point.map(r), normal: hit.normal.map(r) }));
```
**Out[5]=**
```text
{"collider":1,"body":0,"distance":2,"point":[0,1,0],"normal":[0,1,0]}
```

`features: true` appends the local `feature` and `localPoint`; with `rayConvention: 'rapier'` a box face gets Rapier's face numbering, so this top face reports id 4.

**In[6]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
const hit = raycast(world, [0, 10, 0], [0, -1, 0], Infinity, { features: true, rayConvention: 'rapier' });
console.log(JSON.stringify({ collider: hit.collider, body: hit.body, distance: r(hit.distance), point: hit.point.map(r), normal: hit.normal.map(r), feature: hit.feature, localPoint: hit.localPoint }));
```
**Out[6]=**
```text
{"collider":1,"body":0,"distance":9,"point":[0,1,0],"normal":[0,1,0],"feature":{"type":"face","id":4},"localPoint":[0,1,0]}
```

### Properties and Relations

`raycast` is `raycastAll(...)[0]`: every entry hit sorted by distance, then collider handle; the nearest reports the lower handle on ties.

**In[7]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const near = addBody(world, { type: 'static', position: [2, 0, 0] });
addCollider(world, near, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const far = addBody(world, { type: 'static', position: [4, 0, 0] });
addCollider(world, far, { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(raycastAll(world, [0, 0, 0], [1, 0, 0]).map((h) => ({ collider: h.collider, body: h.body, distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r) }))));
console.log(String(raycast(world, [0, 0, 0], [1, 0, 0])?.collider));
```
**Out[7]=**
```text
[{"collider":1,"body":0,"distance":1,"point":[1,0,0],"normal":[-1,0,0]},{"collider":2,"body":1,"distance":3,"point":[3,0,0],"normal":[-1,0,0]}]
1
```

A ray starting inside a capsule hits at distance 0 with the normal `-direction`; `skipInitial: true` drops that distance-zero hit and reports nothing.

**In[8]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'capsule', radius: 0.5, halfHeight: 1 }, density: 1 });
const inside = raycast(world, [0, 0.3, 0.1], [1, 0, 0]);
console.log(JSON.stringify({ ...inside, distance: r(inside.distance), point: inside.point.map(r), normal: inside.normal.map(r) }));
console.log(String(raycast(world, [0, 0.3, 0.1], [1, 0, 0], Infinity, { skipInitial: true })));
```
**Out[8]=**
```text
{"collider":1,"body":0,"distance":0,"point":[0,0.3,0.1],"normal":[-1,0,0]}
undefined
```

`solid: false` finds the exit surface instead: two concentric spheres report both exits with the normals facing the ray origin, and a `maxDistance` shorter than the exit distance reports nothing.

**In[9]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, body, { shape: { type: 'sphere', radius: 2 }, density: 1 });
const exits = raycastAll(world, [0, 0, 0], [1, 0, 0], Infinity, { solid: false });
console.log(JSON.stringify(exits.map((h) => ({ collider: h.collider, distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r) }))));
console.log(String(raycast(world, [0, 0, 0], [1, 0, 0], 0.5, { solid: false })));
```
**Out[9]=**
```text
[{"collider":1,"distance":1,"point":[1,0,0],"normal":[-1,0,0]},{"collider":2,"distance":2,"point":[2,0,0],"normal":[-1,0,0]}]
undefined
```

### Possible Issues

Argument validation runs before the scene is read: a zero direction, a non-positive or NaN bound, non-boolean option values, an unknown convention and a wrong-length vector each throw with the rejected value echoed back.

**In[10]:=**
```ts
const world = createWorld({ dims: 3 });
const attempt = (origin, direction, maxDistance, filter) => {
  try {
    raycast(world, origin, direction, maxDistance, filter);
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

See [`raycastAll`](raycastAll.md) for every hit sorted by distance, [`visitRayHits`](visitRayHits.md) for a bounded segment walk with early exit, [`castRayOnShape`](castRayOnShape.md) to ray a single shape, and [`createQueryIndex`](createQueryIndex.md) for a captured repeated-query wrapper.

[`raycastAll`](raycastAll.md) · [`visitRayHits`](visitRayHits.md) · [`castRayOnShape`](castRayOnShape.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L104`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L104)

<!-- END GENERATED -->
