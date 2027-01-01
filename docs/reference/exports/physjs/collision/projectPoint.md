[PhysJS Reference](../../index.md) / [Collision](index.md) / projectPoint

# projectPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:940`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L940)

**Usage**

```ts
projectPoint(world, point, filter?)
```

`projectPoint(world, point, filter?)` returns the closest point on the nearest scene collider, measured on the closed solid by default, with the `point`, the outward `normal` and an `inside` flag, or `undefined` when no enabled collider passes the `filter`.

## Import

```ts
import { projectPoint } from '@danielsimonjr/physjs';
```

## Details

- Solid mode (`solid` omitted, `undefined` or `true`) measures the point against the candidate colliders through the same narrowphase that `pointQuery` uses, with the point entering as a radius-0 core. Outside a solid, `distance` is the surface gap in metres, `point` is the closest surface point in world metres and `normal` is the unit outward surface normal, pointing from the surface toward the query point.
- A point inside or exactly on the boundary reports `inside: true`, `distance: 0`, `point: <the query point echoed back, padded to three components in a 2-D world>` and `normal: [0, 0, 0]`. The boundary touch belongs to `inside`, matching the closed-solid containment rule `separation <= 0` that `pointQuery` applies.
- The `QueryFilter` (`flags` bitmask of `QueryFilterFlags`, `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types`, `predicate`) selects the candidates; sensors are included by default, and disabled colliders and colliders of disabled bodies never count. The candidate with the smallest `distance` wins, and equal distances keep the collider with the lowest handle. Every containing collider reads `distance` 0, so among nested or overlapping solids the result names the lowest containing handle, not the closest surface.
- With 8 or more colliders in the world, the search uses a tree of bounding boxes and visits the nearer boxes first. It skips a collider whose box is farther away than the best projection. The result is the same. A `predicate` then runs for fewer colliders and in a different order, so do not depend on the number or the order of its calls.
- `solid: false` searches the nearest surface by absolute distance instead, delegating to `projectPointAndGetFeature`: inside a solid the result is the closest boundary point with a unit outward `normal`, a positive `distance` and a negative `signedDistance` of the same size in metres. Results in this mode also carry a `feature` and a shape-space `localPoint`. This is the only mode that reports how deep inside a point sits.
- `filter` doubles as the option bag: a `solid` key that is present and not boolean throws `TypeError: solid must be boolean`; `solid: undefined` behaves like solid mode. `point` is read by `readWorldVector`: `[x, y, z]` in a 3-D world, `[x, y]` in a 2-D world, plain array or typed array. A wrong length throws `TypeError: point must be an array of N numbers` and a non-finite component throws `RangeError: point[i] must be a finite number`.
- Companions: `projectPointAndGetFeature` is the surface search this call delegates to and returns a `FeatureProjection`, or `undefined` when there is no candidate; `projectPointOnShape` projects against one shape with no scene; `pointQuery` answers the containment question the `inside` flag agrees with; `visitPointHits` streams the same containment sequence; `createQueryIndex(world).projectPoint` gives the same results from a captured scene, which needs `refresh()` after scene edits.
- The call reads the scene only, mutates nothing and needs no `step`, so a freshly built world is queryable at once; result objects are fresh, so they can be kept across pose edits.

### TypeScript signatures

```ts
function projectPoint(world: World, point: NumericInput, filter?: ProjectionOptions): PointProjection | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
import { addBody, addCollider, createWorld, projectPoint, projectPointAndGetFeature } from '@danielsimonjr/physjs';
```

### Basic Examples

A unit sphere at the origin: an exterior point keeps the gap, the surface point and the outward normal; an interior point is its own closest point, at distance 0 with a zero normal.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const close = (a, b) => a.every((x, k) => Math.abs(x - b[k]) < 1e-12);
const outside = projectPoint(world, [1.5, 0, 0]);
assert.ok(!outside.inside && Math.abs(outside.distance - 0.5) < 1e-12);
assert.ok(close(outside.point, [1, 0, 0]) && close(outside.normal, [1, 0, 0]));
const inside = projectPoint(world, [0.5, 0, 0]);
assert.ok(inside.inside && inside.distance === 0);
assert.ok(close(inside.point, [0.5, 0, 0]) && close(inside.normal, [0, 0, 0]));
assert.deepEqual([outside.collider, outside.body, inside.collider, inside.body], [1, 0, 1, 0]);
console.log(JSON.stringify(outside));
console.log(JSON.stringify(inside));
```
**Out[1]=**
```text
{"collider":1,"body":0,"distance":0.5,"inside":false,"point":[1,0,0],"normal":[1,0,0]}
{"collider":1,"body":0,"distance":0,"inside":true,"point":[0.5,0,0],"normal":[0,0,0]}
```

In a 2-D world the point is `[x, y]`, the interior point echoes back padded to `[x, y, 0]`, and an exterior point projects onto the nearest edge or corner.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [12, 6] }, density: 1 });
const close = (a, b) => a.every((x, k) => Math.abs(x - b[k]) < 1e-12);
const inside = projectPoint(world, [2, 2]);
assert.ok(inside.inside && inside.distance === 0);
assert.ok(close(inside.point, [2, 2, 0]) && close(inside.normal, [0, 0, 0]));
const edge = projectPoint(world, [14, 0]);
assert.ok(!edge.inside && Math.abs(edge.distance - 2) < 1e-12);
assert.ok(close(edge.point, [12, 0, 0]) && close(edge.normal, [1, 0, 0]));
const corner = projectPoint(world, [15, 10]);
assert.ok(Math.abs(corner.distance - 5) < 1e-12 && close(corner.point, [12, 6, 0]));
assert.deepEqual([inside.collider, inside.body, edge.collider, edge.body], [1, 0, 1, 0]);
console.log(JSON.stringify(inside));
console.log(JSON.stringify(edge));
console.log(corner.distance);
console.log(JSON.stringify(corner.point));
```
**Out[2]=**
```text
{"collider":1,"body":0,"distance":0,"inside":true,"point":[2,2,0],"normal":[0,0,0]}
{"collider":1,"body":0,"distance":2,"inside":false,"point":[12,0,0],"normal":[1,0,0]}
5
[12,6,0]
```

### Scope

In a sensor-only scene the sensor counts by default and drops out under `excludeSensors`, leaving no candidate and returning `undefined`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const zone = addBody(world, { type: 'static' });
addCollider(world, zone, { shape: { type: 'sphere', radius: 1 }, density: 1, sensor: true });
const close = (a, b) => a.every((x, k) => Math.abs(x - b[k]) < 1e-12);
const hit = projectPoint(world, [2, 0, 0]);
assert.ok(!hit.inside && Math.abs(hit.distance - 1) < 1e-12);
assert.ok(close(hit.point, [1, 0, 0]) && close(hit.normal, [1, 0, 0]));
const none = projectPoint(world, [2, 0, 0], { excludeSensors: true });
assert.equal(none, undefined);
assert.deepEqual([hit.collider, hit.body], [1, 0]);
console.log(JSON.stringify(hit));
console.log(JSON.stringify(none));
```
**Out[3]=**
```text
{"collider":1,"body":0,"distance":1,"inside":false,"point":[1,0,0],"normal":[1,0,0]}
undefined
```

Nested solids: solid mode reads distance 0 on the containing collider with the lowest handle, while `solid: false` finds the inner sphere, whose boundary is closest to the query point.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'sphere', radius: 10 }, density: 1 });
addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const p = [0, 0.75, 0];
const close = (a, b) => a.every((x, k) => Math.abs(x - b[k]) < 1e-12);
const solid = projectPoint(world, p);
assert.ok(solid.collider === 1 && solid.inside && solid.distance === 0);
assert.ok(close(solid.point, p) && close(solid.normal, [0, 0, 0]));
const surface = projectPoint(world, p, { solid: false });
assert.ok(surface.collider === 2 && surface.inside);
assert.ok(Math.abs(surface.distance - 0.25) < 1e-12 && Math.abs(surface.signedDistance + 0.25) < 1e-12);
assert.ok(close(surface.point, [0, 1, 0]) && close(surface.localPoint, [0, 1, 0]) && close(surface.normal, [0, 1, 0]));
assert.deepEqual([solid.body, surface.body], [0, 0]);
assert.deepEqual(surface.feature, { type: 'face', id: 0 });
console.log(JSON.stringify(solid));
console.log(JSON.stringify(surface));
```
**Out[4]=**
```text
{"collider":1,"body":0,"distance":0,"inside":true,"point":[0,0.75,0],"normal":[0,0,0]}
{"feature":{"type":"face","id":0},"localPoint":[0,1,0],"point":[0,1,0],"normal":[0,1,0],"signedDistance":-0.25,"distance":0.25,"inside":true,"collider":2,"body":0}
```

### Properties and Relations

For this point outside a box, the solid search and the surface search (`projectPointAndGetFeature`) agree on distance, inside, point and normal; the surface search adds the feature, the signed distance and the shape-space localPoint.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'box', halfExtents: [1, 1, 1] }, density: 1 });
const p = [2, 0.5, 0.25];
const solidHit = projectPoint(world, p);
const surfaceHit = projectPointAndGetFeature(world, p);
const close = (a, b) => a.every((x, k) => Math.abs(x - b[k]) < 1e-12);
for (const hit of [solidHit, surfaceHit]) {
  assert.ok(!hit.inside && Math.abs(hit.distance - 1) < 1e-12);
  assert.ok(close(hit.point, [1, 0.5, 0.25]) && close(hit.normal, [1, 0, 0]));
}
assert.ok(Math.abs(surfaceHit.signedDistance - 1) < 1e-12 && close(surfaceHit.localPoint, [1, 0.5, 0.25]));
assert.deepEqual(surfaceHit.feature, { type: 'face', id: 0 });
assert.deepEqual([solidHit.collider, solidHit.body, surfaceHit.collider, surfaceHit.body], [1, 0, 1, 0]);
console.log(JSON.stringify(solidHit));
console.log(JSON.stringify(surfaceHit));
console.log(
  Math.abs(solidHit.distance - surfaceHit.distance) < 1e-12 &&
  solidHit.inside === surfaceHit.inside &&
  solidHit.point.every((x, i) => Math.abs(x - surfaceHit.point[i]) < 1e-12) &&
  solidHit.normal.every((x, i) => Math.abs(x - surfaceHit.normal[i]) < 1e-12)
);
```
**Out[5]=**
```text
{"collider":1,"body":0,"distance":1,"inside":false,"point":[1,0.5,0.25],"normal":[1,0,0]}
{"feature":{"type":"face","id":0},"localPoint":[1,0.5,0.25],"point":[1,0.5,0.25],"normal":[1,0,0],"signedDistance":1,"distance":1,"inside":false,"collider":1,"body":0}
true
```

Equal distances keep the collider with the lowest handle; excluding it through `excludeCollider` flips the answer to the next equally close collider.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [-3.5, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const other = addBody(world, { type: 'static', position: [3.5, 0] });
addCollider(world, other, { shape: { type: 'circle', radius: 1 }, density: 1 });
const close = (a, b) => a.every((x, k) => Math.abs(x - b[k]) < 1e-12);
const first = projectPoint(world, [0, 0]);
assert.ok(first.collider === 1 && Math.abs(first.distance - 2.5) < 1e-12);
assert.ok(close(first.point, [-2.5, 0, 0]) && close(first.normal, [1, 0, 0]));
const second = projectPoint(world, [0, 0], { excludeCollider: 1 });
assert.ok(second.collider === 2 && Math.abs(second.distance - 2.5) < 1e-12);
assert.ok(close(second.point, [2.5, 0, 0]) && close(second.normal, [-1, 0, 0]));
assert.deepEqual([first.body, second.body], [0, 1]);
console.log(JSON.stringify(first));
console.log(JSON.stringify(second));
```
**Out[6]=**
```text
{"collider":1,"body":0,"distance":2.5,"inside":false,"point":[-2.5,0,0],"normal":[1,0,0]}
{"collider":2,"body":1,"distance":2.5,"inside":false,"point":[2.5,0,0],"normal":[-1,0,0]}
```

The rule for equal distances is the same in a world with 9 colliders, where the search uses a tree. The circles 3 and 7 are both 2 m away, and the result is the collider 3. The `predicate` runs for fewer than 9 colliders.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
for (const x of [9, -9, 3, 8, -8, 7, -3, -7, 6]) {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
}
let calls = 0;
const hit = projectPoint(world, [0, 0], {
  predicate: () => {
    calls += 1;
    return true;
  },
});
assert.equal(hit.collider, 3);
assert.ok(Math.abs(hit.distance - 2) < 1e-12);
assert.ok(calls < 9);
const next = projectPoint(world, [0, 0], { excludeCollider: 3 });
assert.equal(next.collider, 7);
assert.ok(Math.abs(next.distance - 2) < 1e-12);
console.log(hit.collider, hit.distance, calls < 9);
```
**Out[7]=**
```text
3 2 true
```

### Possible Issues

A non-boolean `solid`, a non-finite coordinate and a wrong point length each throw with the offending input named.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const report = (point, filter, name, message) =>
  assert.throws(() => projectPoint(world, point, filter), (e) => {
    assert.equal(e.name, name);
    assert.equal(e.message, message);
    console.log(e.name + ': ' + e.message);
    return true;
  });
report([0, 0, 0], { solid: 0 }, 'TypeError', 'solid must be boolean');
report([0, 0, 0], { solid: null }, 'TypeError', 'solid must be boolean');
report([0, NaN, 0], undefined, 'RangeError', 'point[1] must be a finite number; got NaN');
report([0, 0], undefined, 'TypeError', 'point must be an array of 3 numbers; got [0,0]');
```
**Out[8]=**
```text
TypeError: solid must be boolean
TypeError: solid must be boolean
RangeError: point[1] must be a finite number; got NaN
TypeError: point must be an array of 3 numbers; got [0,0]
```

Solid mode hides depth: every interior point, deep or shallow, reads distance 0 with a zero normal. Use `solid: false` for the signed depth to the boundary.

**In[9]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [-3.5, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const close = (a, b) => a.every((x, k) => Math.abs(x - b[k]) < 1e-12);
const solid = projectPoint(world, [-2.75, 0]);
assert.ok(solid.inside && solid.distance === 0);
assert.ok(close(solid.point, [-2.75, 0, 0]) && close(solid.normal, [0, 0, 0]));
const surface = projectPoint(world, [-2.75, 0], { solid: false });
assert.ok(surface.inside && Math.abs(surface.distance - 0.25) < 1e-12 && Math.abs(surface.signedDistance + 0.25) < 1e-12);
assert.ok(close(surface.point, [-2.5, 0, 0]) && close(surface.localPoint, [1, 0, 0]) && close(surface.normal, [1, 0, 0]));
assert.deepEqual([solid.collider, solid.body, surface.collider, surface.body], [1, 0, 1, 0]);
assert.deepEqual(surface.feature, { type: 'face', id: 0 });
console.log(JSON.stringify(solid));
console.log(JSON.stringify(surface));
```
**Out[9]=**
```text
{"collider":1,"body":0,"distance":0,"inside":true,"point":[-2.75,0,0],"normal":[0,0,0]}
{"feature":{"type":"face","id":0},"localPoint":[1,0,0],"point":[-2.5,0,0],"normal":[1,0,0],"signedDistance":-0.25,"distance":0.25,"inside":true,"collider":1,"body":0}
```

Handles carry no world identity, and `excludeBody` and `excludeCollider` are compared by number without a liveness check. A collider handle from another world excludes the local collider with the same number, and an unknown handle excludes nothing; neither throws.

**In[10]:=**
```ts
const build = (position) => {
  const world = createWorld({ dims: 2 });
  const body = addBody(world, { type: 'static', position });
  const collider = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
  return { world, collider };
};
const here = build([5, 0]);
const elsewhere = build([-9, 0]);
assert.equal(elsewhere.collider, here.collider);
const unknown = projectPoint(here.world, [0, 0], { excludeCollider: 99 });
assert.ok(Math.abs(unknown.distance - 4) < 1e-12);
const foreign = projectPoint(here.world, [0, 0], { excludeCollider: elsewhere.collider });
assert.equal(foreign, undefined);
console.log(unknown.distance);
console.log(foreign);
```
**Out[10]=**
```text
4
undefined
```

## See Also

See [`projectPointAndGetFeature`](projectPointAndGetFeature.md) for the surface search with feature and signed depth, [`pointQuery`](pointQuery.md) for the containment query the `inside` flag agrees with, [`visitPointHits`](visitPointHits.md) for the streaming containment form, and [`createQueryIndex`](createQueryIndex.md) for the indexed wrapper.

[`projectPointAndGetFeature`](projectPointAndGetFeature.md) · [`pointQuery`](pointQuery.md) · [`visitPointHits`](visitPointHits.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L940`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L940)

<!-- END GENERATED -->
