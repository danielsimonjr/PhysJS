[PhysJS Reference](../../index.md) / [Collision](index.md) / pointQuery

# pointQuery

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:831`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L831)

**Usage**

```ts
pointQuery(world, point, filter?)
```

`pointQuery(world, point, filter?)` returns the handles of the enabled colliders whose solid contains `point` (boundary included), in ascending collider-handle order; the point enters the narrowphase as a core of radius 0, and the test uses the same surface gap that `findContacts` and `overlap` use.

## Import

```ts
import { pointQuery } from '@danielsimonjr/physjs';
```

## Details

- A collider is reported when its surface gap to the point, `separation` in metres, satisfies `separation <= 0`: positive means clear of the solid, zero is on the boundary and negative means the point is inside. A collider whose axis-aligned bounding box does not contain the point is skipped before that test. The returned array is new on each call and is empty when nothing matches.
- `point` is a world point: `[x, y, z]` in a 3-D world, `[x, y]` in a 2-D world (the plane `z = 0` of the same engine). A plain array and a typed array such as `Float64Array` are both accepted. A value that is not an array, or has the wrong length, throws `TypeError: point must be an array of N numbers`; a non-finite component throws `RangeError: point[i] must be a finite number`. The point is checked before the filter.
- `filter` is a `QueryFilter`; every restriction that is set must pass. `flags` is a bitmask of `QueryFilterFlags`: `EXCLUDE_FIXED` 1, `EXCLUDE_KINEMATIC` 2, `EXCLUDE_DYNAMIC` 4, `EXCLUDE_SENSORS` 8, `EXCLUDE_SOLIDS` 16, with `ONLY_DYNAMIC` 3, `ONLY_KINEMATIC` 5 and `ONLY_FIXED` 6 as composites. A value that is not an integer from 0 to 0x1f throws `RangeError: flags contains an invalid mask`. The other fields are `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate(handle, record)`. The predicate runs before the geometry test, so it also receives colliders that do not contain the point.
- Without a filter, sensor colliders are included. Disabled colliders and colliders on disabled bodies are never reported.
- For a half-space collider the point is contained when `n · (point - origin) <= 0`, where `n` is the outward normal: the solid side, plane included.
- The gap is computed in floating point, so a point meant to be exactly on a surface can fall on either side when the shape is rotated or its coordinates are not exact. In a 2-D world a planar edge test gives the gap. In a 3-D world spheres and capsules use closest points on their cores, and the other finite shapes use GJK, which treats cores within 1e-9 m as touching.
- Segments and plain triangles have no thickness. `triangleMesh` builds one flat triangle collider per face, so a point in the space that a closed mesh encloses is not reported unless it lies on a face.
- The point probe skips the one-sided chain rule that `overlap` applies to placed shapes. A point on a one-sided segment is reported for either winding, and a point on the shared endpoint of two segments is tested against each segment separately.
- Companions: `visitPointHits` runs the same search and passes each `(collider, body)` to a visitor, which must return a boolean; it returns `{ visited, stopped }`. `createQueryIndex(world).pointQuery` answers from a captured scene, so it needs `refresh()` to see any later change. `projectPoint` returns only the nearest collider, and by default its `inside` flag uses the same `separation <= 0` test. `overlap` searches with a placed shape in place of the point.
- The call only reads the world. It uses the current body poses, so no `step` is needed before a query on a new world.

### TypeScript signatures

```ts
function pointQuery(world: World, point: NumericInput, filter?: QueryFilter): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, pointQuery, projectPoint, setBodyEnabled, setColliderEnabled, visitPointHits } from '@danielsimonjr/physjs';
import assert from "node:assert/strict";
```

### Basic Examples

A sphere and a box in a 3-D world: a point inside the sphere, a point on its surface and a point inside the box are each reported by handle; a point clear of both is not.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const ball = addBody(world, { type: 'static', position: [5, 0, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const block = addBody(world, { type: 'static', position: [0, 0, 5] });
addCollider(world, block, { shape: { type: 'box', halfExtents: [2, 1, 1] }, density: 1 });
const points = [[5.7, 0, 0], [6, 0, 0], [1, 0.5, 5.5], [2.5, 1.5, 6.5]];
const found = points.map((point) => pointQuery(world, point));
assert.deepEqual(found, [[1], [1], [2], []]);
for (const handles of found) console.log(JSON.stringify(handles));
```
**Out[1]=**
```text
[1]
[1]
[2]
[]
```

In a 2-D world the point is `[x, y]`, and a point exactly 1 m from the centre of a unit circle is on the boundary and is reported.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const wall = addBody(world, { type: 'static' });
addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [2, 1] }, density: 1 });
const ball = addBody(world, { type: 'static', position: [5, 0] });
addCollider(world, ball, { shape: { type: 'circle', radius: 1 }, density: 1 });
const points = [[1, 0.5], [3, 0], [5, 1], [5, 1.2]];
const found = points.map((point) => pointQuery(world, point));
assert.deepEqual(found, [[1], [], [2], []]);
for (const handles of found) console.log(JSON.stringify(handles));
```
**Out[2]=**
```text
[1]
[]
[2]
[]
```

### Scope

`visitPointHits` passes the same hits to a visitor until it returns false, and reports how far it got.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const anchor = addBody(world, { type: 'static' });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 2 }, density: 1 });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const seen = [];
const all = visitPointHits(world, [0.5, 0, 0], (collider) => {
  seen.push(collider);
  return true;
});
const first = visitPointHits(world, [0.5, 0, 0], () => false);
const none = visitPointHits(world, [9, 9, 9], () => false);
assert.deepEqual(seen, [1, 2]);
assert.deepEqual(seen, pointQuery(world, [0.5, 0, 0]));
assert.deepEqual(all, { visited: 2, stopped: false });
assert.deepEqual(first, { visited: 1, stopped: true });
assert.deepEqual(none, { visited: 0, stopped: false });
console.log(JSON.stringify(seen));
console.log(JSON.stringify(all));
console.log(JSON.stringify(first));
console.log(JSON.stringify(none));
```
**Out[3]=**
```text
[1,2]
{"visited":2,"stopped":false}
{"visited":1,"stopped":true}
{"visited":0,"stopped":false}
```

Sensors are included by default; `excludeSensors` or the `EXCLUDE_SENSORS` flag (8) removes them.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const solid = addBody(world, { type: 'static' });
addCollider(world, solid, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const zone = addBody(world, { type: 'static' });
addCollider(world, zone, { shape: { type: 'sphere', radius: 1 }, density: 1, sensor: true });
const filters = [undefined, { excludeSensors: true }, { flags: 8 }];
const found = filters.map((filter) => pointQuery(world, [0, 0, 0], filter));
assert.deepEqual(found, [[1, 2], [1], [1]]);
for (const handles of found) console.log(JSON.stringify(handles));
```
**Out[4]=**
```text
[1,2]
[1]
[1]
```

Body-type `flags` select which body types the search sees; `EXCLUDE_FIXED` (1) drops the colliders of static bodies.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const fixed = addBody(world, { type: 'static' });
addCollider(world, fixed, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const moving = addBody(world, { type: 'dynamic', mass: 1 });
addCollider(world, moving, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const everything = pointQuery(world, [0, 0, 0]);
const notFixed = pointQuery(world, [0, 0, 0], { flags: 1 });
assert.deepEqual(everything, [1, 2]);
assert.deepEqual(notFixed, [2]);
console.log(JSON.stringify(everything));
console.log(JSON.stringify(notFixed));
```
**Out[5]=**
```text
[1,2]
[2]
```

### Properties and Relations

`projectPoint` agrees with this query: an interior point is reported and projects with `distance` 0 and `inside` true; an exterior point is not reported and projects to the surface with its distance and outward normal.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const anchor = addBody(world, { type: 'static' });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const within = projectPoint(world, [0.5, 0, 0]);
const outside = projectPoint(world, [1.5, 0, 0]);
assert.deepEqual(pointQuery(world, [0.5, 0, 0]), [1]);
assert.deepEqual(pointQuery(world, [1.5, 0, 0]), []);
assert.equal(within.inside, true);
assert.equal(within.distance, 0);
assert.deepEqual(within.point, [0.5, 0, 0]);
assert.deepEqual(within.normal, [0, 0, 0]);
assert.equal(outside.inside, false);
assert.equal(outside.distance, 0.5);
for (const v of [outside.point, outside.normal]) {
  v.forEach((x, k) => assert.ok(Math.abs(x - [1, 0, 0][k]) < 1e-12));
}
for (const hit of [within, outside]) {
  assert.equal(hit.collider, 1);
  assert.equal(hit.body, 0);
  console.log(JSON.stringify(hit));
}
```
**Out[6]=**
```text
{"collider":1,"body":0,"distance":0,"inside":true,"point":[0.5,0,0],"normal":[0,0,0]}
{"collider":1,"body":0,"distance":0.5,"inside":false,"point":[1,0,0],"normal":[1,0,0]}
```

Disabling the owning body or the collider itself removes the collider from the search; enabling it again restores it.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const holder = addBody(world, { type: 'static' });
const hit = addCollider(world, holder, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const found = [pointQuery(world, [0, 0, 0])];
setBodyEnabled(world, holder, false);
found.push(pointQuery(world, [0, 0, 0]));
setBodyEnabled(world, holder, true);
found.push(pointQuery(world, [0, 0, 0]));
setColliderEnabled(world, hit, false);
found.push(pointQuery(world, [0, 0, 0]));
setColliderEnabled(world, hit, true);
found.push(pointQuery(world, [0, 0, 0]));
assert.deepEqual(found, [[1], [], [1], [], [1]]);
for (const handles of found) console.log(JSON.stringify(handles));
```
**Out[7]=**
```text
[1]
[]
[1]
[]
[1]
```

### Possible Issues

A point of the wrong length, a non-finite component and an invalid `flags` mask each throw an error that names the input. When both the point and the mask are wrong, the point is reported.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const flat = createWorld({ dims: 2 });
const messages = [];
const attempt = (w, point, filter) => {
  try {
    pointQuery(w, point, filter);
  } catch (e) {
    messages.push(e.name + ': ' + e.message);
  }
};
attempt(world, [0, 0]);
attempt(world, [0, NaN, 0]);
attempt(world, null, { flags: 1.2 });
attempt(world, [0, 0, 0], { flags: 1.2 });
attempt(flat, [0, 0, 0]);
assert.deepEqual(messages, [
  'TypeError: point must be an array of 3 numbers; got [0,0]',
  'RangeError: point[1] must be a finite number; got NaN',
  'TypeError: point must be an array of 3 numbers; got null',
  'RangeError: flags contains an invalid mask',
  'TypeError: point must be an array of 2 numbers; got [0,0,0]'
]);
for (const message of messages) console.log(message);
```
**Out[8]=**
```text
TypeError: point must be an array of 3 numbers; got [0,0]
RangeError: point[1] must be a finite number; got NaN
TypeError: point must be an array of 3 numbers; got null
RangeError: flags contains an invalid mask
TypeError: point must be an array of 2 numbers; got [0,0,0]
```

`excludeBody` and `excludeCollider` are compared by number and are not checked. Handles carry no world identity, so a handle from another world can exclude an unrelated collider here, and a handle that names nothing is ignored.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
const here = addBody(world, { type: 'static' });
addCollider(world, here, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const other = createWorld({ dims: 3 });
const there = addBody(other, { type: 'static' });
const foreign = addCollider(other, there, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const plain = pointQuery(world, [0, 0, 0]);
const excluded = pointQuery(world, [0, 0, 0], { excludeCollider: foreign });
const ignored = pointQuery(world, [0, 0, 0], { excludeCollider: 99 });
assert.deepEqual(plain, [1]);
assert.deepEqual(excluded, []);
assert.deepEqual(ignored, [1]);
console.log(JSON.stringify(plain));
console.log(JSON.stringify(excluded));
console.log(JSON.stringify(ignored));
```
**Out[9]=**
```text
[1]
[]
[1]
```

`visitPointHits` checks the visitor before the search, so a value that is not a function throws even in an empty world.

**In[10]:=**
```ts
const world = createWorld({ dims: 3 });
const empty = pointQuery(world, [0, 0, 0]);
assert.equal(empty.length, 0);
let message = '';
try {
  visitPointHits(world, [0, 0, 0], null);
} catch (e) {
  message = e.name + ': ' + e.message;
}
assert.equal(message, 'TypeError: visitor must be a function');
console.log(message);
```
**Out[10]=**
```text
TypeError: visitor must be a function
```

## See Also

See [`visitPointHits`](visitPointHits.md) for the visitor form of this query, [`overlap`](overlap.md) for the placed-shape variant, [`projectPoint`](projectPoint.md) for the nearest point with an `inside` flag, [`queryAabb`](queryAabb.md) for the bounding-box test, and [`createQueryIndex`](createQueryIndex.md) for queries on a captured scene.

[`visitPointHits`](visitPointHits.md) · [`overlap`](overlap.md) · [`projectPoint`](projectPoint.md) · [`queryAabb`](queryAabb.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L831`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L831)

<!-- END GENERATED -->
