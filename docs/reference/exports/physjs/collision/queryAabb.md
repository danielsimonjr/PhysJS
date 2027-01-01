[PhysJS Reference](../../index.md) / [Collision](index.md) / queryAabb

# queryAabb

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:856`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L856)

**Usage**

```ts
queryAabb(world, min, max, filter?)
```

`queryAabb(world, min, max, filter?)` returns the handles of the enabled colliders whose world-frame axis-aligned bounding box overlaps the query box, in ascending collider-handle order. The function tests only bounds, so it can report false positives near rotated and curved shapes.

## Import

```ts
import { queryAabb } from '@danielsimonjr/physjs';
```

## Details

- `min` and `max` are the opposite corner points of an axis-aligned world-frame box in metres: `[x, y, z]` in a 3-D world, `[x, y]` in a 2-D world. A plain array and a typed array such as `Float64Array` both work. A value with the wrong length or a value that is not an array throws `TypeError: min must be an array of N numbers; got ...` (label `min` or `max`), and a non-finite component throws `RangeError: min[k] must be a finite number; got ...`.
- Both corners are read before the scan. `RangeError: min must not exceed max` is thrown when a `min` component is greater than the matching `max` component. Equal components are valid, so the box can have zero thickness on any axis.
- For each finite collider the test is `aabbOverlap(queryBox, colliderAabb(world, record))`. The test is inclusive on every axis: a query box that shares only a face, an edge or a corner with the bounds of the collider is reported. The result is a new array of handles in ascending order.
- The collider bounds are the geometric world bounds (`colliderAabb` with margin 0). They do not include `contactSkin`. Contact detection uses the same bounds grown by the skin, so a pair can be a contact candidate when this query does not report an overlap.
- `filter` is a `QueryFilter`. `flags` is a bitmask of `QueryFilterFlags`: `EXCLUDE_FIXED` 1, `EXCLUDE_KINEMATIC` 2, `EXCLUDE_DYNAMIC` 4, `EXCLUDE_SENSORS` 8 and `EXCLUDE_SOLIDS` 16, with the composites `ONLY_DYNAMIC` 3, `ONLY_KINEMATIC` 5 and `ONLY_FIXED` 6. A value that is not an integer from 0 to 31 throws `RangeError: flags contains an invalid mask`. The other fields are `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate(handle, record)`. All given restrictions apply together.
- Sensor colliders are included by default. Disabled colliders and the colliders of disabled bodies are never reported. The colliders of sleeping bodies are reported, because only the enabled state is checked. The `predicate` runs before the bounds test, so it also receives colliders outside the query box.
- A half-space collider is tested against its plane, not against finite bounds. The query box is reported when its deepest corner satisfies `n · (corner - origin) <= 0`, where `n` is the outward world normal and `origin` is the plane origin. Thus a box that touches the plane, crosses it or lies in the solid side is reported, and a box fully on the open side is not.
- A query box in an empty corner of the bounds of a sphere, a rotated box or a mesh triangle is still reported. To refine the result, use an exact query such as `overlap` or `pointQuery`.
- `visitAabb` passes the same matches to a visitor as `(collider, body)` until the visitor returns `false`, and returns `{ visited, stopped }`. The `queryAabb` method of `createQueryIndex(world)` reads a captured scene, so call `refresh()` after the world changes.
- The query reads the current body poses and does not change the world. No `step` is needed before a query of a new world.

### TypeScript signatures

```ts
function queryAabb(world: World, min: NumericInput, max: NumericInput, filter?: QueryFilter): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
import { addBody, addCollider, createQueryIndex, createWorld, pointQuery, queryAabb, setBodyEnabled, setColliderEnabled, visitAabb } from '@danielsimonjr/physjs';
```

### Basic Examples

A sphere and a box in a 3-D world: boxes over each collider are reported by handle; a region clear of both bounds is not.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const ball = addBody(world, { type: 'static', position: [5, 0, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const block = addBody(world, { type: 'static', position: [0, 0, 5] });
addCollider(world, block, { shape: { type: 'box', halfExtents: [2, 1, 1] }, density: 1 });
const overBall = queryAabb(world, [4.5, -1, -1], [6, 1, 1]);
const overBlock = queryAabb(world, [-2, -1, 4], [2, 1, 6]);
const clear = queryAabb(world, [9, -1, -1], [10, 1, 1]);
assert.deepEqual(overBall, [1]);
assert.deepEqual(overBlock, [2]);
assert.deepEqual(clear, []);
console.log(JSON.stringify(overBall));
console.log(JSON.stringify(overBlock));
console.log(JSON.stringify(clear));
```
**Out[1]=**
```text
[1]
[2]
[]
```

In a 2-D world the corners are `[x, y]`, and the test is inclusive: a query box sharing only the bounding-box face at `x = 2` still reports, a box 1 mm beyond it does not, and a box equal to the bounds of the ball reports.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const wall = addBody(world, { type: 'static' });
addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [2, 1] }, density: 1 });
const ball = addBody(world, { type: 'static', position: [5, 0] });
addCollider(world, ball, { shape: { type: 'circle', radius: 1 }, density: 1 });
const inside = queryAabb(world, [-1, -1], [2, 0]);
const face = queryAabb(world, [2, -1], [2.2, 1]);
const beyond = queryAabb(world, [2.001, -1], [2.2, 1]);
const equal = queryAabb(world, [4, -1], [6, 1]);
assert.deepEqual(inside, [1]);
assert.deepEqual(face, [1]);
assert.deepEqual(beyond, []);
assert.deepEqual(equal, [2]);
for (const hits of [inside, face, beyond, equal]) console.log(JSON.stringify(hits));
```
**Out[2]=**
```text
[1]
[1]
[]
[2]
```

### Scope

`visitAabb` streams the same hits until the visitor returns false, and reports how far it got.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const anchor = addBody(world, { type: 'static' });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 2 }, density: 1 });
addCollider(world, anchor, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const min = [-0.5, 0, 0], max = [0.5, 0, 0];
const hits = queryAabb(world, min, max);
const all = visitAabb(world, min, max, () => true);
const first = visitAabb(world, min, max, () => false);
assert.deepEqual(hits, [1, 2]);
assert.deepEqual(all, { visited: 2, stopped: false });
assert.deepEqual(first, { visited: 1, stopped: true });
console.log(JSON.stringify(hits));
console.log(JSON.stringify(all));
console.log(JSON.stringify(first));
```
**Out[3]=**
```text
[1,2]
{"visited":2,"stopped":false}
{"visited":1,"stopped":true}
```

Sensors count by default; `excludeSensors` or the `EXCLUDE_SENSORS` flag (8) removes them.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const solid = addBody(world, { type: 'static' });
addCollider(world, solid, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const zone = addBody(world, { type: 'static' });
addCollider(world, zone, { shape: { type: 'sphere', radius: 1 }, density: 1, sensor: true });
const min = [-0.5, 0, 0], max = [0.5, 0, 0];
const all = queryAabb(world, min, max);
const byField = queryAabb(world, min, max, { excludeSensors: true });
const byFlag = queryAabb(world, min, max, { flags: 8 });
assert.deepEqual(all, [1, 2]);
assert.deepEqual(byField, [1]);
assert.deepEqual(byFlag, [1]);
for (const hits of [all, byField, byFlag]) console.log(JSON.stringify(hits));
```
**Out[4]=**
```text
[1,2]
[1]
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
const all = queryAabb(world, [-0.5, 0, 0], [0.5, 0, 0]);
const notFixed = queryAabb(world, [-0.5, 0, 0], [0.5, 0, 0], { flags: 1 });
assert.deepEqual(all, [1, 2]);
assert.deepEqual(notFixed, [2]);
console.log(JSON.stringify(all));
console.log(JSON.stringify(notFixed));
```
**Out[5]=**
```text
[1,2]
[2]
```

### Properties and Relations

The bounds test can report a box in an empty corner of the bounding box of a sphere. Here `pointQuery` shows that even the corner of the query box nearest to the centre is outside the ball.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const ball = addBody(world, { type: 'static', position: [5, 0, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const bounds = queryAabb(world, [5.6, 0.9, 0], [6.2, 1.4, 0.5]);
const exact = pointQuery(world, [5.6, 0.9, 0]);
assert.deepEqual(bounds, [1]);
assert.deepEqual(exact, []);
console.log(JSON.stringify(bounds));
console.log(JSON.stringify(exact));
```
**Out[6]=**
```text
[1]
[]
```

`createQueryIndex` captures the scene, and `index.queryAabb` gives the same result as the direct call while the world is unchanged.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const ball = addBody(world, { type: 'static', position: [5, 0, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const block = addBody(world, { type: 'static', position: [0, 0, 5] });
addCollider(world, block, { shape: { type: 'box', halfExtents: [2, 1, 1] }, density: 1 });
const index = createQueryIndex(world);
const min = [4, -1, -1], max = [6, 1, 1];
const direct = queryAabb(world, min, max);
const captured = index.queryAabb(min, max);
assert.deepEqual(direct, [1]);
assert.deepEqual(captured, direct);
console.log(JSON.stringify(direct));
console.log(JSON.stringify(captured));
console.log(JSON.stringify(direct) === JSON.stringify(captured));
```
**Out[7]=**
```text
[1]
[1]
true
```

Disabling the collider removes it from the search, and re-enabling restores it. Disabling the body also removes it.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const holder = addBody(world, { type: 'static' });
const hit = addCollider(world, holder, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const search = () => queryAabb(world, [-1, -1, -1], [1, 1, 1]);
const results = [search()];
setColliderEnabled(world, hit, false);
results.push(search());
setColliderEnabled(world, hit, true);
results.push(search());
setBodyEnabled(world, holder, false);
results.push(search());
assert.deepEqual(results, [[1], [], [1], []]);
for (const hits of results) console.log(JSON.stringify(hits));
```
**Out[8]=**
```text
[1]
[]
[1]
[]
```

A half-space is tested against its plane, not finite bounds: a box touching the plane from the open side reports, a box strictly on the open side does not, and a box that lies in the solid side reports.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1 });
const touching = queryAabb(world, [-2, 0, -2], [2, 1, 2]);
const above = queryAabb(world, [-2, 0.1, -2], [2, 1, 2]);
const below = queryAabb(world, [-2, -1, -2], [2, 0, 2]);
assert.deepEqual(touching, [1]);
assert.deepEqual(above, []);
assert.deepEqual(below, [1]);
for (const hits of [touching, above, below]) console.log(JSON.stringify(hits));
```
**Out[9]=**
```text
[1]
[]
[1]
```

### Possible Issues

A wrong corner shape, a non-finite component, an inverted box, an out-of-range `flags` mask and a 3-component corner in a 2-D world each throw with the offending input named.

**In[10]:=**
```ts
const world = createWorld({ dims: 3 });
const flat = createWorld({ dims: 2 });
const attempt = (w, min, max, filter) => {
  try {
    queryAabb(w, min, max, filter);
    return 'accepted';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const results = [
  attempt(world, [0, 0]),
  attempt(world, [0, 0, 0], [NaN, 0, 0]),
  attempt(world, null),
  attempt(world, [1, 0, 0], [0, 0, 0]),
  attempt(world, [0, 0, 0], [0, 0, 0], { flags: 1.2 }),
  attempt(flat, [0, 0, 0]),
];
assert.deepEqual(results, [
  'TypeError: min must be an array of 3 numbers; got [0,0]',
  'RangeError: max[0] must be a finite number; got NaN',
  'TypeError: min must be an array of 3 numbers; got null',
  'RangeError: min must not exceed max',
  'RangeError: flags contains an invalid mask',
  'TypeError: min must be an array of 2 numbers; got [0,0,0]',
]);
for (const line of results) console.log(line);
```
**Out[10]=**
```text
TypeError: min must be an array of 3 numbers; got [0,0]
RangeError: max[0] must be a finite number; got NaN
TypeError: min must be an array of 3 numbers; got null
RangeError: min must not exceed max
RangeError: flags contains an invalid mask
TypeError: min must be an array of 2 numbers; got [0,0,0]
```

Handles carry no world identity, and `excludeBody` and `excludeCollider` are compared by number without a check. A handle from another world does not throw: here it excludes an unrelated collider that has the same number.

**In[11]:=**
```ts
const part = { shape: { type: 'sphere', radius: 1 }, density: 1 };
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static' }), part);
const other = createWorld({ dims: 3 });
const foreign = addCollider(other, addBody(other, { type: 'static' }), part);
const all = queryAabb(world, [-1, -1, -1], [1, 1, 1]);
const filtered = queryAabb(world, [-1, -1, -1], [1, 1, 1], { excludeCollider: foreign });
assert.deepEqual(all, [1]);
assert.equal(foreign, 1);
assert.deepEqual(filtered, []);
console.log(JSON.stringify(all));
console.log(JSON.stringify(filtered));
```
**Out[11]=**
```text
[1]
[]
```

## See Also

See [`visitAabb`](visitAabb.md) for the streaming form of this query, [`colliderAabb`](colliderAabb.md) for the bounds it tests, [`pointQuery`](pointQuery.md) and [`overlap`](overlap.md) for the narrow-phase exact tests, and [`createQueryIndex`](createQueryIndex.md) for queries on a captured scene.

[`visitAabb`](visitAabb.md) · [`colliderAabb`](colliderAabb.md) · [`pointQuery`](pointQuery.md) · [`overlap`](overlap.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L856`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L856)

<!-- END GENERATED -->
