[PhysJS Reference](../../index.md) / [Collision](index.md) / queryAabb

# queryAabb

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:557`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L557)

**Usage**

```ts
queryAabb(world, min, max, filter?)
```

`queryAabb(world, min, max, filter?)` returns the handles of every live collider whose world-frame axis-aligned bounding box overlaps the query box, in ascending collider-handle order; it is the pure broadphase box test the engine seeds narrowphase with, so it may report false positives near rotated and curved shapes.

## Import

```ts
import { queryAabb } from '@danielsimonjr/physjs';
```

## Details

- `min` and `max` are the opposite corner points of an axis-aligned world-frame box in metres, read by `readWorldVector`: `[x, y, z]` in a 3-D world, `[x, y]` in a 2-D world (the plane `z = 0` of the same engine). A plain array or a typed array such as `Float64Array` both work. A value with the wrong length or a non-array value throws `TypeError: min must be an array of N numbers; got ...` (label `min` or `max`), and a non-finite component throws `RangeError: min[k] must be a finite number; got ...`.
- Both corners are read before the scan, then compared axis by axis and `RangeError: min must not exceed max` is thrown when any `min` component is greater than the matching `max` component. The comparison runs on the stored 3-component corners, so in a 2-D world the equal `z = 0` values always pass.
- Per collider the test is `aabbOverlap(queryBox, colliderAabb(world, collider))`, inclusive on every axis: a query box sharing only a face, an edge or a corner with the collider's bounds is reported. Candidates run in creation order and the result is a fresh array of handles sorted ascending.
- The collider bounds are the geometric world bounds in metres (`colliderAabb` at margin 0). The pairing broadphase that seeds `findContacts` grows the same bounds by the contact skin; this query compares the un-padded bounds, so pending contacts inside the skin do not widen the reported set.
- Candidates come from the `QueryFilter`: `flags` (a bitmask of `QueryFilterFlags` — `EXCLUDE_FIXED` 1, `EXCLUDE_KINEMATIC` 2, `EXCLUDE_DYNAMIC` 4, `EXCLUDE_SENSORS` 8, `EXCLUDE_SOLIDS` 16, with `ONLY_DYNAMIC` 3, `ONLY_KINEMATIC` 5 and `ONLY_FIXED` 6 as composites, validated as an integer from 0 to 0x1f or `RangeError: flags contains an invalid mask`), `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate(handle, record)`. Sensor colliders are included by default; disabled colliders and colliders on disabled bodies never count; sleeping bodies still count, because the gate only checks enabled state.
- A half-space collider is tested against its plane directly instead of through finite bounds: the query box is reported whenever the corner pushed farthest into the solid side satisfies `n · (corner - origin) <= 0`, so any box that reaches, touches or crosses the plane counts, and a box strictly on the open side does not.
- The report is exact only in the axis-aligned sense: a query box overlapping a rotated rectangle's corner region, a sphere's bounding box outside the ball, or a mesh triangle's bounds is still reported, because only the bounds are tested. Refine with the narrow-phase queries (`overlap`, `pointQuery`, `projectPoint`, `raycast`).
- Companions: `visitAabb` streams the same sequence of `(collider, body)` hits with a boolean visitor until it returns `false`, returning `{ visited, stopped }`; `createQueryIndex(world).queryAabb` reproduces the results but reads the captured index, so it needs `refresh()` after geometry edits; `colliderAabb` exposes the bounds this query tests; `aabbOverlap` is the same inclusive test for two supplied boxes.
- The call reads the scene only and mutates nothing; no `step` is needed before querying a freshly built world.

### TypeScript signatures

```ts
function queryAabb(world: World, min: NumericInput, max: NumericInput, filter?: QueryFilter): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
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
console.log(JSON.stringify(queryAabb(world, [4.5, -1, -1], [6, 1, 1])));
console.log(JSON.stringify(queryAabb(world, [-2, -1, 4], [2, 1, 6])));
console.log(JSON.stringify(queryAabb(world, [9, -1, -1], [10, 1, 1])));
```
**Out[1]=**
```text
[1]
[2]
[]
```

In a 2-D world the corners are `[x, y]`, and the test is inclusive: a query box sharing only the bounding-box face at `x = 2` still reports, a box 1 mm beyond it does not, and a box touching the ball's bounds on all faces reports.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const wall = addBody(world, { type: 'static' });
addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [2, 1] }, density: 1 });
const ball = addBody(world, { type: 'static', position: [5, 0] });
addCollider(world, ball, { shape: { type: 'circle', radius: 1 }, density: 1 });
console.log(JSON.stringify(queryAabb(world, [-1, -1], [2, 0])));
console.log(JSON.stringify(queryAabb(world, [2, -1], [2.2, 1])));
console.log(JSON.stringify(queryAabb(world, [2.001, -1], [2.2, 1])));
console.log(JSON.stringify(queryAabb(world, [4, -1], [6, 1])));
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
console.log(JSON.stringify(queryAabb(world, [-0.5, 0, 0], [0.5, 0, 0])));
const visit = visitAabb(world, [-0.5, 0, 0], [0.5, 0, 0], () => true);
console.log(JSON.stringify(visit));
console.log(JSON.stringify(visitAabb(world, [-0.5, 0, 0], [0.5, 0, 0], () => false)));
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
console.log(JSON.stringify(queryAabb(world, [-0.5, 0, 0], [0.5, 0, 0])));
console.log(JSON.stringify(queryAabb(world, [-0.5, 0, 0], [0.5, 0, 0], { excludeSensors: true })));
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
console.log(JSON.stringify(queryAabb(world, [-0.5, 0, 0], [0.5, 0, 0])));
console.log(JSON.stringify(queryAabb(world, [-0.5, 0, 0], [0.5, 0, 0], { flags: 1 })));
```
**Out[5]=**
```text
[1,2]
[2]
```

### Properties and Relations

The bounds test can report a corner region of a sphere's bounding box the ball itself does not fill; the narrow-phase `pointQuery` refines it.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const ball = addBody(world, { type: 'static', position: [5, 0, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(queryAabb(world, [5.6, 0.9, 0], [6.2, 1.4, 0.5])));
console.log(JSON.stringify(pointQuery(world, [5.6, 0.9, 0])));
```
**Out[6]=**
```text
[1]
[]
```

`createQueryIndex` captures the scene and reproduces the scan results through `index.queryAabb` until geometry changes.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const ball = addBody(world, { type: 'static', position: [5, 0, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const block = addBody(world, { type: 'static', position: [0, 0, 5] });
addCollider(world, block, { shape: { type: 'box', halfExtents: [2, 1, 1] }, density: 1 });
const index = createQueryIndex(world);
const min = [4, -1, -1], max = [6, 1, 1];
console.log(JSON.stringify(queryAabb(world, min, max)));
console.log(JSON.stringify(index.queryAabb(min, max)));
console.log(JSON.stringify(queryAabb(world, min, max)) === JSON.stringify(index.queryAabb(min, max)));
```
**Out[7]=**
```text
[1]
[1]
true
```

Disabling the collider or its body removes it from the search; re-enabling restores it.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const holder = addBody(world, { type: 'static' });
const hit = addCollider(world, holder, { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(JSON.stringify(queryAabb(world, [-1, -1, -1], [1, 1, 1])));
setColliderEnabled(world, hit, false);
console.log(JSON.stringify(queryAabb(world, [-1, -1, -1], [1, 1, 1])));
setColliderEnabled(world, hit, true);
setBodyEnabled(world, holder, false);
console.log(JSON.stringify(queryAabb(world, [-1, -1, -1], [1, 1, 1])));
```
**Out[8]=**
```text
[1]
[]
[]
```

A half-space is tested against its plane, not finite bounds: a box touching the plane reports, a box strictly on the open side does not, and a box that merely reaches the solid side reports.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1 });
console.log(JSON.stringify(queryAabb(world, [-2, 0, -2], [2, 1, 2])));
console.log(JSON.stringify(queryAabb(world, [-2, 0.1, -2], [2, 1, 2])));
console.log(JSON.stringify(queryAabb(world, [-2, -1, -2], [2, 0, 2])));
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
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(world, [0, 0]);
attempt(world, [0, 0, 0], [NaN, 0, 0]);
attempt(world, null);
attempt(world, [1, 0, 0], [0, 0, 0]);
attempt(world, [0, 0, 0], [0, 0, 0], { flags: 1.2 });
attempt(flat, [0, 0, 0]);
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

## See Also

See [`visitAabb`](visitAabb.md) for the streaming form of this query, [`colliderAabb`](colliderAabb.md) for the bounds it tests, [`pointQuery`](pointQuery.md) and [`overlap`](overlap.md) for the narrow-phase exact tests, and [`createQueryIndex`](createQueryIndex.md) for the captured wrapper.

[`visitAabb`](visitAabb.md) · [`colliderAabb`](colliderAabb.md) · [`pointQuery`](pointQuery.md) · [`overlap`](overlap.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L557`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L557)

<!-- END GENERATED -->
