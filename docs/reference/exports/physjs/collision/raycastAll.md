[PhysJS Reference](../../index.md) / [Collision](index.md) / raycastAll

# raycastAll

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:239`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/queries.ts#L239)

**Usage**

```ts
raycastAll(world, origin, direction, maxDistance?, filter?)
```

`raycastAll(world, origin, direction, maxDistance?, filter?)` returns one `SceneRayHit`, `{ collider, body, distance, point, normal }`, for each collider on the ray from `origin` along `direction` within `maxDistance` metres, sorted by `distance` and then by collider handle. By default a ray that starts strictly inside a collider hits it at distance 0 with the normal `-direction`; `solid: false` finds the exit instead, with a normal that faces the ray origin.

## Import

```ts
import { raycastAll } from '@danielsimonjr/physjs';
```

## Details

- `origin` and `direction` are `[x, y, z]` in a 3-D world and `[x, y]` in a 2-D world. Plain arrays and typed arrays such as `Float64Array` both work. A wrong length throws a `TypeError` such as `origin must be an array of 3 numbers; got [0,2]`, and a component that is not finite throws `RangeError`.
- `direction` does not have to be a unit vector. It is normalized, with rescaling of very small and very large values, so `distance` is always in metres along the ray. A zero direction throws `RangeError: direction must not be the zero vector`, and a direction whose length overflows throws `RangeError: direction must have finite length`.
- `maxDistance` is an inclusive upper bound in metres and defaults to `Infinity`. `NaN`, 0 and negative values throw `RangeError: maxDistance must be a number > 0 (Infinity allowed); got ...`. A value that is not a number throws `TypeError`.
- Each collider gives at most one hit: its entry, or its exit when `solid: false` applies. A ray that goes through a solid does not report the far side as a second hit.
- The list is sorted by `distance` first and by collider handle second, so a nearer collider comes first even when its handle is higher. `raycast` returns entry `[0]` of this list, so on a tie for the nearest hit the lower handle wins. A miss returns an empty array, not `undefined`.
- `point` and `normal` are world triples; in a 2-D world their z component is 0. `body` is the handle of the body that owns the collider. In a new world the first body handle is 0 and the first collider handle is 1.
- A ray that starts strictly inside a solid collider hits it at distance 0 with the normal `-direction` (normalized). With `solid: false` the ray finds the exit surface, and the normal faces the ray origin. `solid: false` does not change `segment2d` and `triangle` colliders, which have no interior. `skipInitial: true` drops the hits at distance 0 and keeps the exits at a positive distance.
- An origin exactly on a boundary also gives distance 0, but the normal depends on the shape. A ball, a capsule or a half-space reports `-direction`. A box, rectangle or polygon that the ray enters through a flat face reports the outward normal of that face.
- `filter` is a `RayOptions` object. Its `QueryFilter` fields `flags`, `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate(handle, record)` select the candidates. Sensors are included unless they are excluded. Disabled colliders and colliders on disabled bodies are never hit. A one-sided `segment2d` is hit from its front side only.
- `features: true` adds `feature` and `localPoint`, the hit in the local frame of the shape. Under the default convention a solid hit from a strictly interior origin has neither field. A `features`, `solid` or `skipInitial` value that is not boolean throws `TypeError`, and a `rayConvention` other than `'physjs'` or `'rapier'` throws `RangeError: invalid rayConvention`.
- `rayConvention: 'rapier'` changes boxes, rectangles, balls and capsules only. With `features`, the face id of a box or rectangle is the axis number for a negative face and the axis number plus 3 for a positive face. For a solid hit from a strictly interior origin, a box or capsule reports the zero normal, and a ball reports the unit normal toward its centre (zero at the centre itself).
- `excludeBody` and `excludeCollider` are compared by number only. A handle that names nothing in `world` excludes nothing and does not throw. Handles carry no world identity, so a handle from another world can exclude an unrelated body or collider. In the same way, the `body` and `collider` of a hit have a meaning only in the world that was queried.
- The query changes nothing in the world, and a new world needs no `step` before it. For repeated queries, `createQueryIndex(world).raycastAll` works on a captured copy of the scene; call `index.refresh()` after the scene changes.

### TypeScript signatures

```ts
function raycastAll(world: World, origin: NumericInput, direction: NumericInput, maxDistance?: number, filter?: RayOptions): SceneRayHit[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, raycast, raycastAll } from '@danielsimonjr/physjs';
```

### Basic Examples

Two spheres of radius 1 m on the ray: each one gives one entry hit, at 1 m and 3 m, sorted by distance.

**In[1]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const hits = raycastAll(world, [0, 0, 0], [1, 0, 0]);
const json = JSON.stringify(hits.map((h) => ({ collider: h.collider, body: h.body, distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r) })));
assert.deepEqual(JSON.parse(json), [
  { collider: 1, body: 0, distance: 1, point: [1, 0, 0], normal: [-1, 0, 0] },
  { collider: 2, body: 1, distance: 3, point: [3, 0, 0], normal: [-1, 0, 0] },
]);
console.log(json);
```
**Out[1]=**
```text
[{"collider":1,"body":0,"distance":1,"point":[1,0,0],"normal":[-1,0,0]},{"collider":2,"body":1,"distance":3,"point":[3,0,0],"normal":[-1,0,0]}]
```

`maxDistance` is inclusive: a bound of 3 m keeps the entry hit at exactly 3 m, and a bound of 2.5 m drops it.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const atLimit = raycastAll(world, [0, 0, 0], [1, 0, 0], 3);
const shorter = raycastAll(world, [0, 0, 0], [1, 0, 0], 2.5);
assert.deepEqual(atLimit.map((h) => h.collider), [1, 2]);
assert.equal(atLimit[1].distance, 3);
assert.deepEqual(shorter.map((h) => h.collider), [1]);
console.log(JSON.stringify(atLimit.map((h) => h.collider)));
console.log(JSON.stringify(shorter.map((h) => h.collider)));
```
**Out[2]=**
```text
[1,2]
[1]
```

`features: true` adds the local `feature` and `localPoint`. With `rayConvention: 'rapier'` the top face of the box reports the Rapier face id 4.

**In[3]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
const hits = raycastAll(world, [0, 10, 0], [0, -1, 0], Infinity, { features: true, rayConvention: 'rapier' });
const json = JSON.stringify(hits.map((h) => ({ collider: h.collider, distance: r(h.distance), feature: h.feature, localPoint: h.localPoint.map(r) })));
assert.deepEqual(JSON.parse(json), [{ collider: 1, distance: 9, feature: { type: 'face', id: 4 }, localPoint: [0, 1, 0] }]);
console.log(json);
```
**Out[3]=**
```text
[{"collider":1,"distance":9,"feature":{"type":"face","id":4},"localPoint":[0,1,0]}]
```

### Scope

The sort is by distance first: collider 2 was created later but is nearer, so it comes first, and `raycast` returns the same collider.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const order = raycastAll(world, [0, 0, 0], [1, 0, 0]).map((h) => h.collider);
const nearest = raycast(world, [0, 0, 0], [1, 0, 0]).collider;
assert.deepEqual(order, [2, 1]);
assert.equal(nearest, 2);
console.log(JSON.stringify(order));
console.log(nearest);
```
**Out[4]=**
```text
[2,1]
2
```

A 2-D world takes `[x, y]` inputs. Sensors are reported by default, so the sensor wall at 0.9 m comes first; `excludeSensors` drops it.

**In[5]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 2 });
const wall = (x, sensor = false) =>
  addCollider(world, addBody(world, { type: 'static', position: [x, 0] }), { shape: { type: 'rectangle', halfExtents: [0.1, 5] }, density: 1, sensor });
wall(4);
wall(2);
wall(1, true);
const all = raycastAll(world, [0, 0], [1, 0]).map((h) => ({ collider: h.collider, distance: r(h.distance) }));
const solids = raycastAll(world, [0, 0], [1, 0], Infinity, { excludeSensors: true }).map((h) => h.collider);
assert.deepEqual(all, [
  { collider: 3, distance: 0.9 },
  { collider: 2, distance: 1.9 },
  { collider: 1, distance: 3.9 },
]);
assert.deepEqual(solids, [2, 1]);
console.log(JSON.stringify(all));
console.log(JSON.stringify(solids));
```
**Out[5]=**
```text
[{"collider":3,"distance":0.9},{"collider":2,"distance":1.9},{"collider":1,"distance":3.9}]
[2,1]
```

Equal distances are sorted by collider handle: two spheres at the same place both report an entry at 1 m, with the lower handle first.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const hits = raycastAll(world, [0, 0, 0], [1, 0, 0]).map((h) => ({ collider: h.collider, distance: h.distance }));
assert.deepEqual(hits, [{ collider: 1, distance: 1 }, { collider: 2, distance: 1 }]);
console.log(JSON.stringify(hits));
```
**Out[6]=**
```text
[{"collider":1,"distance":1},{"collider":2,"distance":1}]
```

### Properties and Relations

A ray from inside a sphere hits it at distance 0 with the normal `-direction`. `skipInitial: true` drops that hit, and `solid: false` reports the exit at 1 m instead.

**In[7]:=**
```ts
const r = (x) => +x.toFixed(6);
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const shown = (options) =>
  JSON.stringify(raycastAll(world, [0, 0, 0], [1, 0, 0], Infinity, options).map((h) => ({ distance: r(h.distance), point: h.point.map(r), normal: h.normal.map(r) })));
const inside = shown({});
const skipped = shown({ skipInitial: true });
const exit = shown({ solid: false });
assert.deepEqual(JSON.parse(inside), [{ distance: 0, point: [0, 0, 0], normal: [-1, 0, 0] }]);
assert.deepEqual(JSON.parse(skipped), []);
assert.deepEqual(JSON.parse(exit), [{ distance: 1, point: [1, 0, 0], normal: [-1, 0, 0] }]);
console.log(inside);
console.log(skipped);
console.log(exit);
```
**Out[7]=**
```text
[{"distance":0,"point":[0,0,0],"normal":[-1,0,0]}]
[]
[{"distance":1,"point":[1,0,0],"normal":[-1,0,0]}]
```

`types` and `predicate` select the candidates. Without a filter the ray hits colliders 1 and 2; both filters drop the static sphere, so only collider 2 is left.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const staticBody = addBody(world, { type: 'static', position: [2, 0, 0] });
const near = addCollider(world, staticBody, { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'dynamic', position: [4, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const hit = (options) => raycastAll(world, [0, 0, 0], [1, 0, 0], Infinity, options).map((h) => h.collider);
const all = hit({});
const dynamic = hit({ types: ['dynamic'] });
const chosen = hit({ predicate: (handle) => handle !== near });
assert.deepEqual(all, [1, 2]);
assert.deepEqual(dynamic, [2]);
assert.deepEqual(chosen, [2]);
console.log(JSON.stringify(all));
console.log(JSON.stringify(dynamic));
console.log(JSON.stringify(chosen));
```
**Out[8]=**
```text
[1,2]
[2]
[2]
```

### Possible Issues

A miss returns an empty array, not the `undefined` that `raycast` returns.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0, 0] }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const misses = raycastAll(world, [0, 5, 0], [1, 0, 0]);
const single = raycast(world, [0, 5, 0], [1, 0, 0]);
assert.deepEqual(misses, []);
assert.equal(single, undefined);
console.log(JSON.stringify(misses));
console.log(String(single));
```
**Out[9]=**
```text
[]
undefined
```

A filter handle from another world is not rejected. The first collider of every new world has the same handle number, so excluding the collider of world `a` in world `b` hides the unrelated sphere there: 1 hit becomes 0.

**In[10]:=**
```ts
const a = createWorld({ dims: 3 });
const b = createWorld({ dims: 3 });
const ball = { shape: { type: 'sphere', radius: 1 }, density: 1 };
const mine = addCollider(a, addBody(a, { type: 'static' }), ball);
const target = addCollider(b, addBody(b, { type: 'static', position: [4, 0, 0] }), ball);
assert.equal(mine, target);
const hits = raycastAll(b, [0, 0, 0], [1, 0, 0]).length;
const foreign = raycastAll(b, [0, 0, 0], [1, 0, 0], Infinity, { excludeCollider: mine }).length;
assert.equal(hits, 1);
assert.equal(foreign, 0);
console.log(JSON.stringify({ hits, foreign }));
```
**Out[10]=**
```text
{"hits":1,"foreign":0}
```

Invalid arguments throw before any collider is tested. The types of the ray options are checked before the vectors, and the direction, `maxDistance` and the vector lengths have their own rules.

**In[11]:=**
```ts
const world = createWorld({ dims: 3 });
const errors = [];
const attempt = (origin, direction, maxDistance, filter) => {
  try {
    raycastAll(world, origin, direction, maxDistance, filter);
  } catch (e) {
    errors.push(e.name + ': ' + e.message);
  }
};
attempt([0, 2, 0], [0, 0, 0]);
attempt([0, 2, 0], [0, -1, 0], 0);
attempt([0, 2, 0], [0, -1, 0], Number.NaN);
attempt([0, 2], [0, -1, 0], Infinity, { features: 1 });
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
**Out[11]=**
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

Use [`raycast`](raycast.md) for the nearest hit only, [`visitRayHits`](visitRayHits.md) for a bounded segment with a visitor that can ignore, stop or shorten the search, [`castRayOnShape`](castRayOnShape.md) for a ray against one shape without a world, and [`createQueryIndex`](createQueryIndex.md) for repeated queries on a captured scene.

[`raycast`](raycast.md) · [`visitRayHits`](visitRayHits.md) · [`castRayOnShape`](castRayOnShape.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L239`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/queries.ts#L239)

<!-- END GENERATED -->
