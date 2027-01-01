[PhysJS Reference](../../index.md) / [Collision](index.md) / raycast

# raycast

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:154`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/queries.ts#L154)

**Usage**

```ts
raycast(world, origin, direction, maxDistance?, filter?)
```

`raycast(world, origin, direction, maxDistance?, filter?)` returns the nearest `SceneRayHit`, `{ collider, body, distance, point, normal }`, on the ray from `origin` along `direction` within `maxDistance` metres, or `undefined` when nothing is hit. By default a ray that starts strictly inside a collider hits it at distance 0 with the normal `-direction`; `solid: false` finds the exit instead, with a normal that faces the ray origin.

## Import

```ts
import { raycast } from '@danielsimonjr/physjs';
```

## Details

- `origin` and `direction` are `[x, y, z]` in a 3-D world and `[x, y]` in a 2-D world. Plain arrays and typed arrays such as `Float64Array` both work. A wrong length throws a `TypeError` such as `origin must be an array of 3 numbers; got [0,2]`, and a component that is not finite throws `RangeError`.
- `direction` does not have to be a unit vector. It is normalized, so `distance` is always in metres along the ray. A direction whose largest component is below 1e-150 or above 1e150 is divided by that component first, which prevents underflow and overflow. A zero direction throws `RangeError: direction must not be the zero vector`, and a direction whose length overflows throws `RangeError: direction must have finite length`.
- `maxDistance` is an inclusive upper bound in metres and defaults to `Infinity`. `NaN`, 0 and negative values throw `RangeError: maxDistance must be a number > 0 (Infinity allowed); got ...`. A value that is not a number throws `TypeError`.
- Each candidate collider is tested first against its world bounding box and then with the ray test of its shape. The hit with the smallest distance wins, and equal distances report the lower collider handle. The result is equal to the first entry of `raycastAll` for the same arguments.
- With 8 or more colliders in the world, the search uses a tree of bounding boxes and visits the nearer boxes first. It skips a collider whose box starts behind the best hit. The result is the same. A `predicate` then runs for fewer colliders and in a different order, so do not depend on the number or the order of its calls.
- `point` and `normal` are world triples; in a 2-D world their z component is 0. In a new world the first body handle is 0 and the first collider handle is 1.
- A ray that starts strictly inside a solid collider hits it at distance 0 with the normal `-direction` (normalized). With `solid: false` the ray finds the exit surface, and the normal faces the ray origin. `solid: false` does not change `segment2d` and `triangle` colliders, which have no interior. `skipInitial: true` drops the hits at distance 0 and keeps the exits at a positive distance.
- An origin exactly on a boundary also gives distance 0, but the normal depends on the shape. A ball, a capsule or a half-space reports `-direction`. A box, rectangle or polygon that the ray enters through a flat face reports the outward normal of that face.
- `filter` is a `RayOptions` object. Its `QueryFilter` fields `flags`, `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate(handle, record)` select the candidates. Sensors are included unless they are excluded. Disabled colliders and colliders on disabled bodies are never hit. A one-sided `segment2d` or `triangle` is hit from its front side only.
- `features: true` adds `feature` and `localPoint`, the hit in the local frame of the shape. Under the default convention a solid hit from a strictly interior origin has neither field. A `features`, `solid` or `skipInitial` value that is not boolean throws `TypeError`, and a `rayConvention` other than `'physjs'` or `'rapier'` throws `RangeError: invalid rayConvention`.
- `rayConvention: 'rapier'` changes boxes, rectangles, balls and capsules only. With `features`, the face id of a box or rectangle is the axis number for a negative face and the axis number plus 3 for a positive face, so the +y face is 4 (it is 1 by default). For a solid hit from a strictly interior origin, a box or capsule reports the zero normal, and a ball reports the unit normal toward its centre (zero at the centre itself).
- `excludeBody` and `excludeCollider` are compared by number only. A handle that names nothing in `world` excludes nothing and does not throw. Handles carry no world identity, so a handle from another world can exclude an unrelated body or collider. In the same way, the `body` and `collider` of a hit have a meaning only in the world that was queried.
- The query changes nothing in the world, and a new world needs no `step` before it. For repeated queries, `createQueryIndex(world).raycast` works on a captured copy of the scene; call `index.refresh()` after the scene changes.

### TypeScript signatures

```ts
function raycast(world: World, origin: NumericInput, direction: NumericInput, maxDistance?: number, filter?: RayOptions): SceneRayHit | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, raycast, raycastAll } from '@danielsimonjr/physjs';
```

### Basic Examples

A ray straight down from 10 m meets the top face of a static box after 9 m, with the outward normal.

**In[1]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
const hit = raycast(world, [0, 10, 0], [0, -1, 0]);
const json = JSON.stringify({ ...hit, distance: r(hit.distance), point: hit.point.map(r), normal: hit.normal.map(r) });
assert.deepEqual(JSON.parse(json), { collider: 1, body: 0, distance: 9, point: [0, 1, 0], normal: [0, 1, 0] });
console.log(json);
```
**Out[1]=**
```text
{"collider":1,"body":0,"distance":9,"point":[0,1,0],"normal":[0,1,0]}
```

The direction does not have to be a unit vector: a downward vector of length 4 gives the same distance of 9 m and the same hit point.

**In[2]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
const hit = raycast(world, [0, 10, 0], [0, -4, 0]);
const json = JSON.stringify({ ...hit, distance: r(hit.distance), point: hit.point.map(r), normal: hit.normal.map(r) });
assert.deepEqual(JSON.parse(json), { collider: 1, body: 0, distance: 9, point: [0, 1, 0], normal: [0, 1, 0] });
console.log(json);
```
**Out[2]=**
```text
{"collider":1,"body":0,"distance":9,"point":[0,1,0],"normal":[0,1,0]}
```

`maxDistance` is in metres along the ray: a bound of 6 m stops before a face that is 9 m down. A ray that starts at x = 3 without a bound reaches the same top face.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
const short = raycast(world, [0, 10, 0], [0, -1, 0], 6);
const side = raycast(world, [3, 10, 0], [0, -1, 0]);
assert.equal(short, undefined);
assert.ok(Math.abs(side.distance - 9) < 1e-9);
console.log(String(short));
console.log(+side.distance.toFixed(6));
```
**Out[3]=**
```text
undefined
9
```

### Scope

The `QueryFilter` fields narrow the search: without a filter the ray hits the outer sphere after 3 m, and `excludeCollider` removes that sphere, so the ray hits the inner one after 4 m.

**In[4]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static', position: [5, 0, 0] });
const outer = addCollider(world, body, { shape: { type: 'sphere', radius: 2 }, density: 1 });
addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const shown = (h) => JSON.stringify({ ...h, distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r) });
const first = shown(raycast(world, [0, 0, 0], [1, 0, 0]));
const second = shown(raycast(world, [0, 0, 0], [1, 0, 0], Infinity, { excludeCollider: outer }));
assert.deepEqual(JSON.parse(first), { collider: 1, body: 0, distance: 3, point: [3, 0, 0], normal: [-1, 0, 0] });
assert.deepEqual(JSON.parse(second), { collider: 2, body: 0, distance: 4, point: [4, 0, 0], normal: [-1, 0, 0] });
console.log(first);
console.log(second);
```
**Out[4]=**
```text
{"collider":1,"body":0,"distance":3,"point":[3,0,0],"normal":[-1,0,0]}
{"collider":2,"body":0,"distance":4,"point":[4,0,0],"normal":[-1,0,0]}
```

In a 2-D world the inputs are `[x, y]`, and the reported `point` and `normal` keep three components with `z = 0`.

**In[5]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
const wall = addBody(world, { type: 'static' });
addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [2, 1] }, density: 1 });
const hit = raycast(world, [0, 3], [0, -1]);
const json = JSON.stringify({ ...hit, distance: r(hit.distance), point: hit.point.map(r), normal: hit.normal.map(r) });
assert.deepEqual(JSON.parse(json), { collider: 1, body: 0, distance: 2, point: [0, 1, 0], normal: [0, 1, 0] });
console.log(json);
```
**Out[5]=**
```text
{"collider":1,"body":0,"distance":2,"point":[0,1,0],"normal":[0,1,0]}
```

`features: true` adds the local `feature` and `localPoint`. With `rayConvention: 'rapier'` a box face gets the Rapier face number, so this top face reports the id 4.

**In[6]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
const hit = raycast(world, [0, 10, 0], [0, -1, 0], Infinity, { features: true, rayConvention: 'rapier' });
const json = JSON.stringify({ distance: r(hit.distance), feature: hit.feature, localPoint: hit.localPoint.map(r) });
assert.deepEqual(JSON.parse(json), { distance: 9, feature: { type: 'face', id: 4 }, localPoint: [0, 1, 0] });
console.log(json);
```
**Out[6]=**
```text
{"distance":9,"feature":{"type":"face","id":4},"localPoint":[0,1,0]}
```

A one-sided triangle is hit from its front side only. The front is the side that the normal `(v1 - v0) x (v2 - v0)` points to, here +z. A ray from the front hits after 3 m, and a ray from the back finds nothing.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const shape = { type: 'triangle', vertices: [[-1, -1, 0], [1, -1, 0], [0, 1, 0]] };
addCollider(world, body, { shape, density: 1, contributesMass: false, oneSided: true });
const front = raycast(world, [0, 0, 3], [0, 0, -1]);
const back = raycast(world, [0, 0, -3], [0, 0, 1]);
assert.ok(Math.abs(front.distance - 3) < 1e-12);
assert.equal(back, undefined);
console.log(+front.distance.toFixed(6), String(back));
```
**Out[7]=**
```text
3 undefined
```

### Properties and Relations

The result of `raycast` is equal to the first entry of `raycastAll`. That list is sorted by distance and then by collider handle.

**In[8]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const near = addBody(world, { type: 'static', position: [2, 0, 0] });
addCollider(world, near, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const far = addBody(world, { type: 'static', position: [4, 0, 0] });
addCollider(world, far, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const all = raycastAll(world, [0, 0, 0], [1, 0, 0]);
const nearest = raycast(world, [0, 0, 0], [1, 0, 0]);
const json = JSON.stringify(all.map((h) => ({ collider: h.collider, body: h.body, distance: r(h.distance) })));
assert.deepEqual(JSON.parse(json), [
  { collider: 1, body: 0, distance: 1 },
  { collider: 2, body: 1, distance: 3 },
]);
assert.deepEqual(nearest, all[0]);
assert.equal(nearest.collider, 1);
console.log(json);
console.log(nearest.collider);
```
**Out[8]=**
```text
[{"collider":1,"body":0,"distance":1},{"collider":2,"body":1,"distance":3}]
1
```

Equal distances report the lower handle, also in a world with 9 colliders, where the search uses a tree. The circles 2 and 3 are both hit after 4 m, and the result is the collider 2.

**In[9]:=**
```ts
const world = createWorld({ dims: 2 });
for (const x of [20, 5, 5, 30, 40, 50, 60, 70, 80]) {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
}
const hit = raycast(world, [0, 0], [1, 0]);
const all = raycastAll(world, [0, 0], [1, 0]);
assert.equal(hit.collider, 2);
assert.ok(Math.abs(hit.distance - 4) < 1e-9);
assert.equal(all.length, 9);
assert.deepEqual(hit, all[0]);
assert.deepEqual([all[1].collider, +all[1].distance.toFixed(6)], [3, 4]);
console.log(hit.collider, +hit.distance.toFixed(6), all.length);
```
**Out[9]=**
```text
2 4 9
```

A ray that starts inside a capsule hits it at distance 0 with the normal `-direction`. `skipInitial: true` drops that hit, so nothing is reported.

**In[10]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'capsule', radius: 0.5, halfHeight: 1 }, density: 1 });
const inside = raycast(world, [0, 0.3, 0.1], [1, 0, 0]);
const json = JSON.stringify({ ...inside, distance: r(inside.distance), point: inside.point.map(r), normal: inside.normal.map(r) });
assert.deepEqual(JSON.parse(json), { collider: 1, body: 0, distance: 0, point: [0, 0.3, 0.1], normal: [-1, 0, 0] });
const skipped = raycast(world, [0, 0.3, 0.1], [1, 0, 0], Infinity, { skipInitial: true });
assert.equal(skipped, undefined);
console.log(json);
console.log(String(skipped));
```
**Out[10]=**
```text
{"collider":1,"body":0,"distance":0,"point":[0,0.3,0.1],"normal":[-1,0,0]}
undefined
```

`solid: false` finds the exit surface: from the centre of two concentric spheres the exits are at 1 m and 2 m, with normals that face the ray origin. A bound of 0.5 m is shorter than the nearest exit, so nothing is reported.

**In[11]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, body, { shape: { type: 'sphere', radius: 2 }, density: 1 });
const exits = raycastAll(world, [0, 0, 0], [1, 0, 0], Infinity, { solid: false });
const json = JSON.stringify(exits.map((h) => ({ collider: h.collider, distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r) })));
assert.deepEqual(JSON.parse(json), [
  { collider: 1, distance: 1, point: [1, 0, 0], normal: [-1, 0, 0] },
  { collider: 2, distance: 2, point: [2, 0, 0], normal: [-1, 0, 0] },
]);
const capped = raycast(world, [0, 0, 0], [1, 0, 0], 0.5, { solid: false });
assert.equal(capped, undefined);
console.log(json);
console.log(String(capped));
```
**Out[11]=**
```text
[{"collider":1,"distance":1,"point":[1,0,0],"normal":[-1,0,0]},{"collider":2,"distance":2,"point":[2,0,0],"normal":[-1,0,0]}]
undefined
```

### Possible Issues

An origin exactly on a flat face also gives distance 0, but the normal is the outward face normal and not `-direction`. Here a slanted ray enters a box from its top face.

**In[12]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
const hit = raycast(world, [0, 1, 0], [1, -1, 0]);
const json = JSON.stringify({ distance: r(hit.distance), normal: hit.normal.map(r) });
assert.deepEqual(JSON.parse(json), { distance: 0, normal: [0, 1, 0] });
console.log(json);
```
**Out[12]=**
```text
{"distance":0,"normal":[0,1,0]}
```

Do not count the calls of a `predicate`. With 7 colliders in a row it runs 7 times. With 8 colliders the tree gives the nearest box first, and it runs 1 time. The hit is at 2 m in both worlds.

**In[13]:=**
```ts
const cast = (count) => {
  const world = createWorld({ dims: 2 });
  for (let i = 0; i < count; i++) {
    const body = addBody(world, { type: 'static', position: [3 * i + 3, 0] });
    addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
  }
  let calls = 0;
  const predicate = () => {
    calls += 1;
    return true;
  };
  const { distance } = raycast(world, [0, 0], [1, 0], Infinity, { predicate });
  return [calls, +distance.toFixed(6)];
};
const results = [cast(7), cast(8)];
assert.deepEqual(results, [[7, 2], [1, 2]]);
console.log(results);
```
**Out[13]=**
```text
[[7,2],[1,2]]
```

A filter handle from another world is not rejected. The first body of every new world has the same handle number, so excluding the hero of world `a` in world `b` hides the unrelated wall there, and the hit at 3 m becomes `undefined`.

**In[14]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const hero = addBody(a, { type: 'kinematic-position' });
const wall = addBody(b, { type: 'static', position: [4, 0] });
addCollider(b, wall, { shape: { type: 'circle', radius: 1 }, density: 1 });
assert.equal(hero, wall);
const hit = raycast(b, [0, 0], [1, 0]);
const foreign = raycast(b, [0, 0], [1, 0], Infinity, { excludeBody: hero });
assert.ok(Math.abs(hit.distance - 3) < 1e-9);
assert.equal(foreign, undefined);
console.log(+hit.distance.toFixed(6), String(foreign));
```
**Out[14]=**
```text
3 undefined
```

Invalid arguments throw before any collider is tested: a zero direction, a bound that is not positive, option values of the wrong type, an unknown convention and a vector of the wrong length.

**In[15]:=**
```ts
const world = createWorld({ dims: 3 });
const errors = [];
const attempt = (origin, direction, maxDistance, filter) => {
  try {
    raycast(world, origin, direction, maxDistance, filter);
  } catch (e) {
    errors.push(e.name + ': ' + e.message);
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
assert.deepEqual(errors, [
  'RangeError: direction must not be the zero vector',
  'RangeError: maxDistance must be a number > 0 (Infinity allowed); got 0',
  'RangeError: maxDistance must be a number > 0 (Infinity allowed); got NaN',
  'TypeError: features must be boolean',
  'TypeError: solid must be boolean',
  'TypeError: skipInitial must be boolean',
  'RangeError: invalid rayConvention',
  'TypeError: origin must be an array of 3 numbers; got [0,2]',
]);
console.log(errors.join('\n'));
```
**Out[15]=**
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

See [`raycastAll`](raycastAll.md) for every hit sorted by distance, [`visitRayHits`](visitRayHits.md) for a bounded segment with a visitor that can ignore, stop or shorten the search, [`castRayOnShape`](castRayOnShape.md) for a ray against one shape without a world, and [`createQueryIndex`](createQueryIndex.md) for repeated queries on a captured scene.

[`raycastAll`](raycastAll.md) · [`visitRayHits`](visitRayHits.md) · [`castRayOnShape`](castRayOnShape.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L154`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/queries.ts#L154)

<!-- END GENERATED -->
