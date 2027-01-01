[PhysJS Reference](../../index.md) / [Collision](index.md) / roundedConvexHull

# roundedConvexHull

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:84`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/shapes.ts#L84)

**Usage**

```ts
roundedConvexHull(vertices, borderRadius)
```

`roundedConvexHull(vertices, borderRadius)` takes the convex hull of a 3-D point cloud, sweeps a sphere of radius `borderRadius` in metres over its volume, and returns the `roundedConvexPolyhedron` descriptor with `vertices` translated so the centre of volume of the swept solid sits at the local origin. The function does not rotate the cloud.

## Import

```ts
import { roundedConvexHull } from '@danielsimonjr/physjs';
```

## Details

- `vertices` is a plain array of at least four points of three finite numbers each (m); each row may be a `number[]` or a typed array such as `Float64Array`. `borderRadius` is a positive finite number (m). The points can be in any order. The cloud may repeat vertices or hold interior points: only the extreme points shape the solid, but every input point stays in the returned `vertices` in the input order.
- The return value is `{ type: 'roundedConvexPolyhedron', borderRadius, vertices }` with no `indices`: the hull is triangulated from the cloud. Each output vertex is a new `number[]` equal to `v - vertices[0] - centroidFromFirst`. The translation keeps the offsets between vertices, to within rounding, and the centre of volume of the sphere-swept hull becomes the local origin. The centroid is measured relative to the first vertex, so a cloud far from the origin keeps its local precision. The input is not mutated.
- The swept solid is the sharp hull grown by `borderRadius`: faces move outward by `r`, hull edges sweep circular sectors, and vertices sweep spherical patches. A collider built from the shape integrates this swept volume by default.
- `massModel: 'core'` uses the unswept sharp hull instead, so the mass and the inertia about the core centroid do not depend on `borderRadius`. The core centroid of an asymmetric hull is not at the local origin. The collider then stores the shift in `centroidOffset`, and its `inertia` includes that shift.
- Parameter checks run before geometry. Fewer than four points throws `TypeError: roundedConvexPolyhedron.vertices must be an array of at least 4 points; got ...`. A non-number component throws `TypeError: roundedConvexPolyhedron.vertices[i][k] must be a number; got ...`. A non-finite component throws `RangeError: roundedConvexPolyhedron.vertices[i][k] must be a finite number; got NaN`. A non-positive or non-finite radius throws `RangeError: roundedConvexPolyhedron.borderRadius must be a finite number > 0; got 0`.
- A coplanar or collinear cloud passes the parameter checks but fails the hull build with `RangeError: roundedConvexPolyhedron requires a noncoplanar hull`. A cloud whose points all coincide throws `RangeError: invalid rounded core size`. A radius so large that the moment integrals overflow throws `RangeError: invalid rounded hull mass properties`.
- The returned vertices satisfy the centring rule that `addCollider` applies to a `roundedConvexPolyhedron` by default. Raw input vertices throw `RangeError: roundedConvexPolyhedron must be centred on its centroid; it is at [...]` unless the raw cloud is already centred. `massModel: 'core'` skips this check.
- Centring does not align the axes. On a dynamic body with the default mass frame, `addCollider` also throws a `RangeError` when the local axes are not principal inertia axes, as for most asymmetric clouds. Use `principalCompound` with `addColliders`, or a body with `massFrame: 'automatic'`, for such a hull.
- The function is 3-D. Use `roundedPolygon` for a disc-swept convex polygon in the plane and `roundedTriangle` for exactly three vertices; both centre their vertices in the same way. The queries `raycast`, `projectPoint`, `pointQuery` and `overlap` measure the swept surface.

### TypeScript signatures

```ts
function roundedConvexHull(vertices: RoundedConvexPolyhedronShape["vertices"], borderRadius: number): RoundedConvexPolyhedronShape
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, raycast, roundedConvexHull, roundedTriangle } from '@danielsimonjr/physjs';
```

### Basic Examples

A four-point cloud returns a `roundedConvexPolyhedron` descriptor whose pairwise vertex offsets match the input cloud.

**In[1]:=**
```ts
const raw = [[0, 0, 0], [1, 0, 0], [0, 2, 0], [0, 0, 3]];
const hull = roundedConvexHull(raw, 0.5);
let drift = 0;
for (let i = 0; i < raw.length; i++)
  for (let j = 0; j < raw.length; j++)
    for (let k = 0; k < 3; k++)
      drift = Math.max(drift, Math.abs(hull.vertices[j][k] - hull.vertices[i][k] - (raw[j][k] - raw[i][k])));
assert.equal(hull.type, 'roundedConvexPolyhedron');
assert.equal(hull.borderRadius, 0.5);
assert.equal(hull.vertices.length, 4);
assert.ok(drift < 1e-12);
console.log(JSON.stringify([hull.type, hull.borderRadius, hull.vertices.length, drift < 1e-12]));
```
**Out[1]=**
```text
["roundedConvexPolyhedron",0.5,4,true]
```

A symmetric octahedron keeps its centre, so opposing rays report equal distances. From 4 m, each x ray travels 2 m and each y ray travels 1.5 m.

**In[2]:=**
```ts
const octa = roundedConvexHull([[1.5, 0, 0], [-1.5, 0, 0], [0, 2, 0], [0, -2, 0], [0, 0, 2.5], [0, 0, -2.5]], 0.5);
const w = createWorld({ dims: 3 });
addCollider(w, addBody(w, { type: 'static' }), { shape: octa, density: 1 });
const east = raycast(w, [4, 0, 0], [-1, 0, 0]).distance;
const west = raycast(w, [-4, 0, 0], [1, 0, 0]).distance;
const down = raycast(w, [0, 4, 0], [0, -1, 0]).distance;
const up = raycast(w, [0, -4, 0], [0, 1, 0]).distance;
assert.ok(Math.abs(east - 2) < 1e-6);
assert.ok(Math.abs(west - 2) < 1e-6);
assert.ok(Math.abs(down - 1.5) < 1e-6);
assert.ok(Math.abs(up - 1.5) < 1e-6);
console.log(JSON.stringify([Math.abs(east - 2) < 1e-6, Math.abs(west - 2) < 1e-6, Math.abs(down - 1.5) < 1e-6, Math.abs(up - 1.5) < 1e-6]));
```
**Out[2]=**
```text
[true,true,true,true]
```

### Scope

The input is a point cloud, not a mesh: interior, on-face and duplicate points are legal. All 11 points stay in the result, and the swept volume equals that of the rounded box with the same corners.

**In[3]:=**
```ts
const corners = Array.from({ length: 8 }, (_, i) => [i & 1 ? 1 : -1, i & 2 ? 2 : -2, i & 4 ? 3 : -3]);
const cloud = [[0, 2, 0], ...corners, [0, 0, 0], corners[0]];
const hull = roundedConvexHull(cloud, 0.5);
const mass = (shape) => {
  const w = createWorld({ dims: 3 });
  const h = addCollider(w, addBody(w, { type: 'static' }), { shape, density: 1 });
  return getCollider(w, h).mass;
};
const fromCloud = mass(hull);
const fromBox = mass({ type: 'roundedBox', halfExtents: [1, 2, 3], borderRadius: 0.5 });
assert.equal(hull.vertices.length, 11);
assert.ok(Math.abs(fromCloud - fromBox) < 1e-6);
console.log(JSON.stringify([hull.vertices.length, Math.abs(fromCloud - fromBox) < 1e-6]));
```
**Out[3]=**
```text
[11,true]
```

Three vertices are out of scope; the dedicated `roundedTriangle` builds that solid.

**In[4]:=**
```ts
let message = '';
try {
  roundedConvexHull([[0, 0, 0], [3, 0, 0], [0, 2, 0]], 0.25);
} catch (e) {
  message = e.name + ': ' + e.message;
}
const tri = roundedTriangle([[0, 0, 0], [3, 0, 0], [0, 2, 0]], 0.25);
assert.equal(message, 'TypeError: roundedConvexPolyhedron.vertices must be an array of at least 4 points; got [0,0,0,3,0,0,0,2,0]');
assert.equal(tri.type, 'roundedTriangle');
assert.equal(tri.vertices.length, 3);
console.log(message);
console.log(tri.type + ', ' + tri.vertices.length + ' vertices');
```
**Out[4]=**
```text
TypeError: roundedConvexPolyhedron.vertices must be an array of at least 4 points; got [0,0,0,3,0,0,0,2,0]
roundedTriangle, 3 vertices
```

### Properties and Relations

`massModel` changes the mass, not the shape. `massModel: 'core'` measures the unswept octahedron, whose volume is 10 m^3, and the default measures the larger swept volume.

**In[5]:=**
```ts
const octa = roundedConvexHull([[1.5, 0, 0], [-1.5, 0, 0], [0, 2, 0], [0, -2, 0], [0, 0, 2.5], [0, 0, -2.5]], 0.5);
const mass = (options) => {
  const w = createWorld({ dims: 3 });
  const h = addCollider(w, addBody(w, { type: 'static' }), { shape: octa, density: 1, ...options });
  return getCollider(w, h).mass;
};
const core = mass({ massModel: 'core' });
const full = mass({});
assert.ok(Math.abs(core - 10) < 1e-6);
assert.ok(full > core);
console.log(JSON.stringify([Math.abs(core - 10) < 1e-6, full > core]));
```
**Out[5]=**
```text
[true,true]
```

The centring rule: addCollider rejects the raw input vertices and accepts the returned vertices.

**In[6]:=**
```ts
const raw = [[0, 0, 0], [1, 0, 0], [0, 2, 0], [0, 0, 3]];
const hull = roundedConvexHull(raw, 0.5);
const w = createWorld({ dims: 3 });
const b = addBody(w, { type: 'static' });
let rejected = '';
try {
  addCollider(w, b, { shape: { ...hull, vertices: raw }, density: 1 });
} catch (e) {
  rejected = e.name + ': ' + e.message;
}
const h = addCollider(w, b, { shape: hull, density: 1 });
const offCentre = rejected.startsWith('RangeError: roundedConvexPolyhedron must be centred on its centroid');
const { mass } = getCollider(w, h);
assert.equal(offCentre, true);
assert.ok(mass > 0);
console.log(JSON.stringify([offCentre, mass > 0]));
```
**Out[6]=**
```text
[true,true]
```

### Possible Issues

A coplanar cloud has no solid hull. The hull build finds this fault after the parameter checks.

**In[7]:=**
```ts
let message = 'accepted';
try {
  roundedConvexHull([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], 0.5);
} catch (e) {
  message = e.name + ': ' + e.message;
}
assert.equal(message, 'RangeError: roundedConvexPolyhedron requires a noncoplanar hull');
console.log(message);
```
**Out[7]=**
```text
RangeError: roundedConvexPolyhedron requires a noncoplanar hull
```

A vertex with a non-finite component and a non-positive radius each fail their own rule.

**In[8]:=**
```ts
const messages = [];
const attempt = (vertices, borderRadius) => {
  try {
    roundedConvexHull(vertices, borderRadius);
    messages.push('accepted');
  } catch (e) {
    messages.push(e.name + ': ' + e.message);
  }
};
attempt([[0, 0, 0], [1, 0, 0], [0, NaN, 0], [0, 0, 3]], 0.2);
attempt([[0, 0, 0], [1, 0, 0], [0, 2, 0], [0, 0, 3]], -0.5);
assert.deepEqual(messages, [
  'RangeError: roundedConvexPolyhedron.vertices[2][1] must be a finite number; got NaN',
  'RangeError: roundedConvexPolyhedron.borderRadius must be a finite number > 0; got -0.5',
]);
console.log(messages.join('\n'));
```
**Out[8]=**
```text
RangeError: roundedConvexPolyhedron.vertices[2][1] must be a finite number; got NaN
RangeError: roundedConvexPolyhedron.borderRadius must be a finite number > 0; got -0.5
```

A radius so large that the moment integrals overflow rejects the hull before a collider is built.

**In[9]:=**
```ts
let message = 'accepted';
try {
  roundedConvexHull([[0, 0, 0], [1, 0, 0], [0, 2, 0], [0, 0, 3]], 1e200);
} catch (e) {
  message = e.name + ': ' + e.message;
}
assert.equal(message, 'RangeError: invalid rounded hull mass properties');
console.log(message);
```
**Out[9]=**
```text
RangeError: invalid rounded hull mass properties
```

## See Also

See [`roundedTriangle`](roundedTriangle.md) for the dedicated solid triangle on three vertices, [`roundedPolygon`](roundedPolygon.md) for the disc-swept 2-D polygon, [`validateShape`](validateShape.md) for standalone shape checks, [`addCollider`](../world/addCollider.md) for insertion, and [`raycast`](raycast.md) for queries against the swept surface.

[`roundedTriangle`](roundedTriangle.md) · [`roundedPolygon`](roundedPolygon.md) · [`validateShape`](validateShape.md) · [`addCollider`](../world/addCollider.md) · [`raycast`](raycast.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L84`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/shapes.ts#L84)

<!-- END GENERATED -->
