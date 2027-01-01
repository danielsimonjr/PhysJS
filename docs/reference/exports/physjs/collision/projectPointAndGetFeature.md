[PhysJS Reference](../../index.md) / [Collision](index.md) / projectPointAndGetFeature

# projectPointAndGetFeature

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:923`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L923)

**Usage**

```ts
projectPointAndGetFeature(world, point, filter?)
```

`projectPointAndGetFeature(world, point, filter?)` returns the closest point on the boundary of the colliders in `world`, for a query point outside or inside a solid. The result also has the normal, the signed distance, the `collider` and `body` handles and the local core `feature`. The function returns `undefined` if no active collider passes the filter.

## Import

```ts
import { projectPointAndGetFeature } from '@danielsimonjr/physjs';
```

## Details

- `point` is a world position in metres, `[x, y]` in a 2-D world and `[x, y, z]` in a 3-D world.
- In the result, `point` is the boundary point in world coordinates and `localPoint` is the same point in the frame of the collider shape. `normal` is a unit vector in world coordinates. These vectors have three components, with `z = 0` in a 2-D world.
- `signedDistance` is in metres and is negative in the interior. `distance` is its absolute value. `inside` is `signedDistance <= 0`, so a point on the boundary counts as inside.
- The normal points outward. A `segment2d` or `triangle` is a two-sided sheet without an interior, and its normal points toward the query point.
- The search compares absolute boundary distances, so an interior point projects to the nearest wall. `projectPoint` with its default solid search returns the query point itself with distance 0 and a zero normal. `projectPoint(world, point, { solid: false })` calls this function.
- `feature` names a `vertex`, an `edge` or a `face` of the sharp core with a local `id`. The side of a 2-D shape is a `face`. Polygons, segments, triangles and convex polyhedra also report `vertices`, the indices into `shape.vertices`, and `weights`, the interpolation weights of these vertices.
- For a rounded shape, the function first finds the closest point of the sharp core. Then it moves the surface point by `borderRadius` along the normal and subtracts `borderRadius` from the signed distance.
- If two colliders are at exactly the same absolute distance, the collider with the lowest handle wins.
- With 8 or more colliders in the world, the search uses a tree of bounding boxes and visits the nearer boxes first. It skips a collider whose box is farther away than the best projection. The result is the same. A `predicate` then runs for fewer colliders and in a different order, so do not depend on the number or the order of its calls.
- Disabled colliders and the colliders of disabled bodies are skipped. Sensors are included unless the filter excludes them.
- The filter accepts all the `QueryFilter` rules: `flags`, `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate`. `flags` is a bitwise OR of `QueryFilterFlags`, an integer from 0 to 31.
- A half-space has an unbounded solid side. Each point projects to its perpendicular foot on the plane, and a point on the plane or on the solid side is inside.
- Throws `TypeError` if `point` has the wrong type or length. Throws `RangeError` for a non-finite component, for an invalid `flags` mask, or for a result outside the numeric range.
- `createQueryIndex(world).projectPointAndGetFeature(point, filter?)` gives the same result for a captured copy of the scene. Edits to the world are not visible in the index until `index.refresh()`.

### TypeScript signatures

```ts
function projectPointAndGetFeature(world: World, point: NumericInput, filter?: QueryFilter): FeatureProjection | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
import { projectPointAndGetFeature, projectPoint, createWorld, addBody, addCollider, createQueryIndex, setPosition } from '@danielsimonjr/physjs';
```

### Basic Examples

The centre of a circle with a radius of 0.25 m is 2 m from the query point. The nearest boundary point is 1.75 m away, and the normal points back toward the query.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0] }), {
  shape: { type: 'circle', radius: 0.25 },
  density: 1,
});
const hit = projectPointAndGetFeature(world, [0, 0]);
assert.deepEqual([hit.distance, hit.inside, hit.signedDistance], [1.75, false, 1.75]);
assert.equal(JSON.stringify([hit.point, hit.localPoint, hit.normal]), '[[1.75,0,0],[-0.25,0,0],[-1,0,0]]');
assert.deepEqual(hit.feature, { type: 'face', id: 0 });
console.log(hit.distance, hit.inside, hit.signedDistance);
console.log(JSON.stringify(hit.point), JSON.stringify(hit.localPoint), JSON.stringify(hit.normal));
console.log(JSON.stringify(hit.feature));
```
**Out[1]=**
```text
1.75 false 1.75
[1.75,0,0] [-0.25,0,0] [-1,0,0]
{"type":"face","id":0}
```

An interior point projects to the nearest wall. The distance is 2.5 m and the signed distance is -2.5 m.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 3 }, density: 1 });
const hit = projectPointAndGetFeature(world, [0.5, 0]);
assert.deepEqual([hit.distance, hit.inside, hit.signedDistance], [2.5, true, -2.5]);
assert.equal(JSON.stringify([hit.point, hit.normal]), '[[3,0,0],[1,0,0]]');
assert.deepEqual(hit.feature, { type: 'face', id: 0 });
console.log(hit.distance, hit.inside, hit.signedDistance);
console.log(JSON.stringify(hit.point), JSON.stringify(hit.normal));
console.log(JSON.stringify(hit.feature));
```
**Out[2]=**
```text
2.5 true -2.5
[3,0,0] [1,0,0]
{"type":"face","id":0}
```

A box reports a face, an edge or a vertex, depending on the closest part of its core. The first two query points are 2 m from the box.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static' }), {
  shape: { type: 'box', halfExtents: [1, 0.5, 0.5] },
  density: 1,
});
const face = projectPointAndGetFeature(world, [3, 0, 0]);
const edge = projectPointAndGetFeature(world, [3, 0.5, 0]);
const corner = projectPointAndGetFeature(world, [3, 1, 2]);
assert.equal(face.distance, 2);
assert.deepEqual(face.feature, { type: 'face', id: 0 });
assert.equal(edge.distance, 2);
assert.deepEqual(edge.feature, { type: 'edge', id: 2 });
assert.deepEqual(corner.feature, { type: 'vertex', id: 0 });
console.log(face.distance, JSON.stringify(face.feature));
console.log(edge.distance, JSON.stringify(edge.feature));
console.log(JSON.stringify(corner.feature));
```
**Out[3]=**
```text
2 {"type":"face","id":0}
2 {"type":"edge","id":2}
{"type":"vertex","id":0}
```

### Scope

The result is undefined while the world has no collider. After a circle is added around the origin, the origin is an interior point.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
assert.equal(projectPointAndGetFeature(world, [0, 0]), undefined);
console.log(projectPointAndGetFeature(world, [0, 0]));
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
assert.equal(projectPointAndGetFeature(world, [0, 0]).inside, true);
console.log(projectPointAndGetFeature(world, [0, 0]).inside);
```
**Out[4]=**
```text
undefined
true
```

Without a filter, the static circle around the query point is nearest, at 0.5 m. With a body type filter, the result is the dynamic circle, at 4 m.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const ground = addCollider(world, addBody(world, { type: 'static', position: [0, 0] }), {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
});
addCollider(world, addBody(world, { type: 'dynamic', position: [5, 0] }), {
  shape: { type: 'circle', radius: 1 },
  density: 1,
});
const hit = projectPointAndGetFeature(world, [0, 0]);
assert.equal(hit.collider, ground);
assert.equal(hit.distance, 0.5);
console.log(hit.collider === ground, hit.distance);
const dynamic = projectPointAndGetFeature(world, [0, 0], { types: ['dynamic'] });
assert.equal(dynamic.distance, 4);
assert.equal(JSON.stringify(dynamic.point), '[4,0,0]');
console.log(dynamic.distance, JSON.stringify(dynamic.point));
```
**Out[5]=**
```text
true 0.5
4 [4,0,0]
```

### Properties and Relations

For an interior point, the solid search of projectPoint returns the query point with distance 0 and a zero normal. This function returns the nearest wall, 2.5 m away.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 3 }, density: 1 });
const solid = projectPoint(world, [0.5, 0]);
const surface = projectPointAndGetFeature(world, [0.5, 0]);
assert.equal(solid.distance, 0);
assert.equal(JSON.stringify([solid.point, solid.normal]), '[[0.5,0,0],[0,0,0]]');
assert.deepEqual([surface.distance, surface.inside, surface.signedDistance], [2.5, true, -2.5]);
assert.equal(JSON.stringify([surface.point, surface.normal]), '[[3,0,0],[1,0,0]]');
assert.deepEqual(projectPoint(world, [0.5, 0], { solid: false }), surface);
console.log(solid.distance, JSON.stringify(solid.point), JSON.stringify(solid.normal));
console.log(surface.distance, surface.inside, surface.signedDistance);
console.log(JSON.stringify(surface.point), JSON.stringify(surface.normal));
```
**Out[6]=**
```text
0 [0.5,0,0] [0,0,0]
2.5 true -2.5
[3,0,0] [1,0,0]
```

The side of a polygon is a face feature. Its weights interpolate the two indexed vertices to the closest core point, here (1, 0).

**In[7]:=**
```ts
const vertices = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'polygon', vertices }, density: 1 });
const hit = projectPointAndGetFeature(world, [3, 0]);
const { feature } = hit;
const core = [0, 1].map((k) => feature.vertices.reduce((s, i, j) => s + vertices[i][k] * feature.weights[j], 0));
assert.equal(hit.distance, 2);
assert.equal(JSON.stringify([hit.point, hit.normal]), '[[1,0,0],[1,0,0]]');
assert.deepEqual(feature, { type: 'face', id: 1, vertices: [1, 2], weights: [0.5, 0.5] });
assert.equal(JSON.stringify(core), '[1,0]');
console.log(hit.distance, JSON.stringify(hit.point), JSON.stringify(hit.normal));
console.log(JSON.stringify(feature));
```
**Out[7]=**
```text
2 [1,0,0] [1,0,0]
{"type":"face","id":1,"vertices":[1,2],"weights":[0.5,0.5]}
```

Two circles are both 0.5 m from the query point. The result is the collider with the lowest handle.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
const first = addCollider(world, addBody(world, { type: 'static', position: [-1, 0] }), {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
});
const second = addCollider(world, addBody(world, { type: 'static', position: [1, 0] }), {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
});
const hit = projectPointAndGetFeature(world, [0, 0]);
assert.equal(first < second, true);
assert.equal(hit.collider, first);
assert.equal(hit.distance, 0.5);
console.log(hit.collider === first, hit.distance);
```
**Out[8]=**
```text
true 0.5
```

The rule for equal distances is the same in a world with 9 colliders, where the search uses a tree. The circles 3 and 7 are both 2 m away, and the result is the collider 3 with the surface point `[2, 0, 0]`.

**In[9]:=**
```ts
const world = createWorld({ dims: 2 });
for (const x of [9, -9, 3, 8, -8, 7, -3, -7, 6]) {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
}
const hit = projectPointAndGetFeature(world, [0, 0]);
assert.deepEqual([hit.collider, hit.distance], [3, 2]);
assert.equal(JSON.stringify(hit.point), '[2,0,0]');
const next = projectPointAndGetFeature(world, [0, 0], { excludeCollider: 3 });
assert.deepEqual([next.collider, next.distance], [7, 2]);
console.log(hit.collider, hit.distance, JSON.stringify(hit.point));
```
**Out[9]=**
```text
3 2 [2,0,0]
```

A point on either side of a half-space projects to its perpendicular foot on the plane. The point 2 m above is outside, and the point 3 m below is inside.

**In[10]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), {
  shape: { type: 'halfSpace2d', normal: [0, 1] },
  density: 1,
});
const above = projectPointAndGetFeature(world, [0, 2]);
const buried = projectPointAndGetFeature(world, [0, -3]);
assert.deepEqual([above.distance, above.inside], [2, false]);
assert.deepEqual([buried.distance, buried.inside], [3, true]);
for (const { point, normal } of [above, buried]) assert.equal(JSON.stringify([point, normal]), '[[0,0,0],[0,1,0]]');
console.log(above.distance, JSON.stringify(above.point), JSON.stringify(above.normal));
console.log(buried.distance, buried.inside, JSON.stringify(buried.point), JSON.stringify(buried.normal));
```
**Out[10]=**
```text
2 [0,0,0] [0,1,0]
3 true [0,0,0] [0,1,0]
```

A query index keeps the captured distance of 1.75 m after the body moves. After index.refresh(), it returns 3.75 m, the same as the direct call.

**In[11]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [2, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const index = createQueryIndex(world);
const distances = [index.projectPointAndGetFeature([0, 0]).distance];
setPosition(world, body, [4, 0]);
distances.push(index.projectPointAndGetFeature([0, 0]).distance);
index.refresh();
distances.push(index.projectPointAndGetFeature([0, 0]).distance);
assert.deepEqual(distances, [1.75, 1.75, 3.75]);
assert.deepEqual(index.projectPointAndGetFeature([0, 0]), projectPointAndGetFeature(world, [0, 0]));
console.log(distances.join('\n'));
console.log(JSON.stringify(index.projectPointAndGetFeature([0, 0])) === JSON.stringify(projectPointAndGetFeature(world, [0, 0])));
```
**Out[11]=**
```text
1.75
1.75
3.75
true
```

### Possible Issues

A non-finite component, an invalid flags mask and a point with the wrong length throw, even in an empty world. A valid call in an empty world returns undefined.

**In[12]:=**
```ts
const world = createWorld({ dims: 2 });
const errors = [];
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    errors.push(e.name + ': ' + e.message);
  }
};
attempt(() => projectPointAndGetFeature(world, [NaN, 0]));
attempt(() => projectPointAndGetFeature(world, [0, 0], { flags: 32 }));
attempt(() => projectPointAndGetFeature(world, [0, 0, 0]));
assert.deepEqual(errors, [
  'RangeError: point[0] must be a finite number; got NaN',
  'RangeError: flags contains an invalid mask',
  'TypeError: point must be an array of 2 numbers; got [0,0,0]',
]);
console.log(errors.join('\n'));
assert.equal(projectPointAndGetFeature(world, [0, 0]), undefined);
console.log(projectPointAndGetFeature(world, [0, 0]));
```
**Out[12]=**
```text
RangeError: point[0] must be a finite number; got NaN
RangeError: flags contains an invalid mask
TypeError: point must be an array of 2 numbers; got [0,0,0]
undefined
```

Sensors are included by default. Here the sensor and a solid sphere have the same surface, and the sensor wins because its handle is lower. Filters select the solid sphere, and then the half-space.

**In[13]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'sphere', radius: 10 }, density: 1 });
const sensor = addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1, sensor: true });
const solid = addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const plane = addCollider(world, body, {
  shape: { type: 'halfSpace', normal: [0, 1, 0] },
  density: 1,
  offset: [0, 4, 0],
});
const p = [0, 0.5, 0];
const found = [
  projectPointAndGetFeature(world, p).collider === sensor,
  projectPointAndGetFeature(world, p, { excludeSensors: true }).collider === solid,
  projectPointAndGetFeature(world, p, { excludeCollider: solid, excludeSensors: true }).collider === plane,
];
assert.deepEqual(found, [true, true, true]);
console.log(found.join('\n'));
```
**Out[13]=**
```text
true
true
true
```

The feature belongs to the sharp core. For a rounded rectangle with a border radius of 0.25 m, the core side is at x = 1 m, but the surface point is at x = 1.25 m.

**In[14]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), {
  shape: { type: 'roundedRectangle', halfExtents: [1, 1], borderRadius: 0.25 },
  density: 1,
});
const hit = projectPointAndGetFeature(world, [3, 0]);
assert.deepEqual([hit.distance, hit.inside, hit.signedDistance], [1.75, false, 1.75]);
assert.equal(JSON.stringify([hit.point, hit.localPoint, hit.normal]), '[[1.25,0,0],[1.25,0,0],[1,0,0]]');
assert.equal(hit.point[0] - 0.25 * hit.normal[0], 1);
assert.deepEqual(hit.feature, { type: 'face', id: 0 });
console.log(hit.distance, hit.inside, hit.signedDistance);
console.log(JSON.stringify(hit.point), JSON.stringify(hit.localPoint), JSON.stringify(hit.normal));
console.log(JSON.stringify(hit.feature));
```
**Out[14]=**
```text
1.75 false 1.75
[1.25,0,0] [1.25,0,0] [1,0,0]
{"type":"face","id":0}
```

The excludeBody and excludeCollider handles are compared by number, without a check that they are live or belong to this world. Here a handle from another world has the same number as the local collider, so it excludes that collider.

**In[15]:=**
```ts
const circle = { shape: { type: 'circle', radius: 1 }, density: 1 };
const other = createWorld({ dims: 2 });
const foreign = addCollider(other, addBody(other, { type: 'static' }), circle);
const world = createWorld({ dims: 2 });
const local = addCollider(world, addBody(world, { type: 'static' }), circle);
const hit = projectPointAndGetFeature(world, [0, 0], { excludeCollider: foreign });
assert.equal(foreign, local);
assert.equal(hit, undefined);
console.log(foreign === local, hit);
```
**Out[15]=**
```text
true undefined
```

## See Also

See [`projectPoint`](projectPoint.md) for the solid search, which leaves an interior point in place, [`projectPointOnShape`](projectPointOnShape.md) for the same projection on one shape without a world, [`pointQuery`](pointQuery.md) for the handles of the colliders that contain a point, [`overlap`](overlap.md) for the handles of the colliders that overlap a placed shape, and [`createQueryIndex`](createQueryIndex.md) for queries on a captured scene.

[`projectPoint`](projectPoint.md) · [`projectPointOnShape`](projectPointOnShape.md) · [`pointQuery`](pointQuery.md) · [`overlap`](overlap.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L923`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L923)

<!-- END GENERATED -->
