[PhysJS Reference](../../index.md) / [Collision](index.md) / convexHull

# convexHull

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:163`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/shapes.ts#L163)

**Usage**

```ts
convexHull(points)
```

`convexHull(points)` computes the convex hull of a 3-D point cloud and returns a `convexPolyhedron` shape descriptor with outward triangle `indices`. The vertices are translated so that the volume centroid of the hull is the local origin. The function does not rotate the cloud.

## Import

```ts
import { convexHull } from '@danielsimonjr/physjs';
```

## Details

- `points` is a plain array of at least four points of three finite numbers each (m). Each point may be a `number[]` or a typed array such as `Float64Array`. The points can be in any order, and the cloud may hold interior and repeated points. The input is not mutated.
- `vertices` holds only the points that a triangle of the hull uses, in new arrays. The order comes from the triangles, so a vertex does not keep its input index. Points strictly inside the hull are dropped. A point on a face or an edge can stay as an extra vertex; it does not change the solid.
- `indices` lists the triangles of the hull as triples of vertex indices, counter-clockwise when seen from outside. The function applies the strict index check of the engine to them. If rounding makes that check fail, the result has no `indices`, and the engine triangulates the vertices itself.
- The origin of the result is the centroid of the hull volume, not the mean of the points. The function works relative to the first point, so a cloud far from the origin keeps its local precision. The centroid itself is not returned.
- The points are checked before the geometry. An argument that is not a plain array throws `TypeError: points must be an array of points`. Fewer than four points throws `RangeError: points needs at least 4 points; got 3`. A point of the wrong length or with a component that is not a number throws a `TypeError` that names the point. A non-finite component throws `RangeError: points[3][2] must be a finite number; got Infinity`.
- Points that are all in one plane, on one line or at one position throw `RangeError: convexHull requires at least four noncoplanar points`. Coordinates so large that the volume integral overflows throw `RangeError: invalid convex hull centroid`. Still larger coordinates throw `RangeError: massProperties: convexPolyhedron is degenerate (zero volume)`.
- The coplanar test has an absolute tolerance, so a very small solid can also throw the noncoplanar error. A right tetrahedron with legs of 0.2 mm is accepted, and one with legs of 0.05 mm is rejected.
- The result satisfies the centring rule of `addCollider`. A `convexPolyhedron` with the raw points throws `RangeError: convexPolyhedron must be centred on its centroid; it is at [...]` unless it is already centred.
- Centring does not align the axes. On a dynamic body with the default mass frame, `addCollider` throws a `RangeError` when the local axes are not principal inertia axes, as for most asymmetric hulls. Use a body with `massFrame: 'automatic'`, or `principalCompound` with `addColliders`, for such a hull.
- `roundedConvexHull` sweeps a sphere over the hull and keeps every input point in the input order. `convexPolygon` is the 2-D counterpart of this function.

### TypeScript signatures

```ts
function convexHull(points: readonly NumericInput[]): ConvexPolyhedronShape
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyAngularImpulse, convexHull, createWorld, getAngularVelocity, getMass, roundedConvexHull } from '@danielsimonjr/physjs';
```

### Basic Examples

The eight corners of a 2 m by 4 m by 6 m box and one interior point give 8 vertices and 12 triangles. The half extents about the centroid are 1, 2 and 3.

**In[1]:=**
```ts
const corners = Array.from({ length: 8 }, (_, i) => [i & 1 ? 12 : 10, i & 2 ? 24 : 20, i & 4 ? 36 : 30]);
const shape = convexHull([[11, 22, 33], ...corners]);
const half = [0, 1, 2].map((k) => Math.max(...shape.vertices.map((v) => Math.abs(v[k]))));
assert.equal(shape.type, 'convexPolyhedron');
assert.equal(shape.vertices.length, 8);
assert.equal(shape.indices.length, 12);
assert.ok(half.every((x, k) => Math.abs(x - (k + 1)) < 1e-12));
console.log(shape.type, shape.vertices.length, shape.indices.length);
console.log(half.map((x) => x.toFixed(6)).join(' '));
```
**Out[1]=**
```text
convexPolyhedron 8 12
1.000000 2.000000 3.000000
```

A right tetrahedron with legs of 4 m has its centroid 1 m from each of the three coordinate planes, so the corner at the origin moves to [-1, -1, -1].

**In[2]:=**
```ts
const shape = convexHull([[0, 0, 0], [4, 0, 0], [0, 4, 0], [0, 0, 4]]);
const expected = [[-1, -1, -1], [-1, -1, 3], [-1, 3, -1], [3, -1, -1]];
const sorted = shape.vertices.map((v) => v.map((x) => Math.round(x * 1e9) / 1e9)).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
assert.deepEqual(sorted, expected);
console.log(JSON.stringify(sorted));
```
**Out[2]=**
```text
[[-1,-1,-1],[-1,-1,3],[-1,3,-1],[3,-1,-1]]
```

### Scope

A solid grid of 27 points is a legal cloud. The centre point is dropped, and the volume is that of the 2 m cube: 8 kg at density 1.

**In[3]:=**
```ts
const grid = Array.from({ length: 27 }, (_, i) => [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)]);
const shape = convexHull(grid);
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape, density: 1 });
const mass = getMass(world, body);
const hasCentre = shape.vertices.some((v) => Math.hypot(...v) < 0.5);
assert.ok(shape.vertices.length < 27);
assert.equal(hasCentre, false);
assert.ok(Math.abs(mass - 8) < 1e-9);
console.log(shape.vertices.length < 27, hasCentre, mass.toFixed(6));
```
**Out[3]=**
```text
true false 8.000000
```

The triangles are outward: the sum of the signed tetrahedron volumes over `indices` is the positive volume of the box, 48 m^3.

**In[4]:=**
```ts
const corners = Array.from({ length: 8 }, (_, i) => [i & 1 ? 12 : 10, i & 2 ? 24 : 20, i & 4 ? 36 : 30]);
const { vertices, indices } = convexHull(corners);
const volume = indices.reduce((sum, [i, j, k]) => {
  const [a, b, c] = [vertices[i], vertices[j], vertices[k]];
  return sum + (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
}, 0);
assert.ok(Math.abs(volume - 48) < 1e-9);
console.log(volume.toFixed(6));
```
**Out[4]=**
```text
48.000000
```

### Properties and Relations

The result goes directly into `addCollider`. The box at density 2 has a mass of 96 kg and principal moments of 416, 320 and 160 kg m^2, so an equal angular impulse gives 1 rad/s about each axis.

**In[5]:=**
```ts
const corners = Array.from({ length: 8 }, (_, i) => [i & 1 ? 12 : 10, i & 2 ? 24 : 20, i & 4 ? 36 : 30]);
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: convexHull(corners), density: 2 });
applyAngularImpulse(world, body, [416, 320, 160]);
const mass = getMass(world, body);
const spin = getAngularVelocity(world, body);
assert.ok(Math.abs(mass - 96) < 1e-9);
assert.ok(spin.every((w) => Math.abs(w - 1) < 1e-9));
console.log(mass.toFixed(6), spin.map((w) => w.toFixed(6)).join(' '));
```
**Out[5]=**
```text
96.000000 1.000000 1.000000 1.000000
```

The centring rule: `addCollider` rejects the raw corners, whose centroid is at [11, 22, 33], and accepts the returned hull.

**In[6]:=**
```ts
const corners = Array.from({ length: 8 }, (_, i) => [i & 1 ? 12 : 10, i & 2 ? 24 : 20, i & 4 ? 36 : 30]);
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic' });
let rejected = 'accepted';
try {
  addCollider(world, body, { shape: { type: 'convexPolyhedron', vertices: corners }, density: 1 });
} catch (e) {
  rejected = e.name + ': ' + e.message;
}
addCollider(world, body, { shape: convexHull(corners), density: 1 });
const mass = getMass(world, body);
const offCentre = rejected.startsWith('RangeError: convexPolyhedron must be centred on its centroid; it is at [');
const centroid = rejected.match(/\[(.*)\]/)[1].split(',').map(Number);
assert.equal(offCentre, true);
assert.ok(centroid.every((x, k) => Math.abs(x - 11 * (k + 1)) < 1e-9));
assert.ok(Math.abs(mass - 48) < 1e-9);
console.log(offCentre, mass.toFixed(6));
```
**Out[6]=**
```text
true 48.000000
```

`roundedConvexHull` keeps all 9 points of a cloud with one interior point. `convexHull` keeps the 8 corners.

**In[7]:=**
```ts
const corners = Array.from({ length: 8 }, (_, i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]);
const cloud = [...corners, [0, 0, 0]];
const sharp = convexHull(cloud);
const rounded = roundedConvexHull(cloud, 0.1);
assert.equal(sharp.vertices.length, 8);
assert.equal(rounded.vertices.length, 9);
console.log(sharp.vertices.length, rounded.vertices.length);
```
**Out[7]=**
```text
8 9
```

### Possible Issues

Too few points, coplanar points and a non-finite component each throw a `RangeError` with their own message.

**In[8]:=**
```ts
const messages = [];
const attempt = (points) => {
  try {
    convexHull(points);
    messages.push('accepted');
  } catch (e) {
    messages.push(e.name + ': ' + e.message);
  }
};
attempt([[0, 0, 0], [1, 0, 0], [0, 1, 0]]);
attempt([[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]]);
attempt([[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, Infinity]]);
assert.deepEqual(messages, [
  'RangeError: points needs at least 4 points; got 3',
  'RangeError: convexHull requires at least four noncoplanar points',
  'RangeError: points[3][2] must be a finite number; got Infinity',
]);
console.log(messages.join('\n'));
```
**Out[8]=**
```text
RangeError: points needs at least 4 points; got 3
RangeError: convexHull requires at least four noncoplanar points
RangeError: points[3][2] must be a finite number; got Infinity
```

Very large coordinates fail in the volume integral. A right tetrahedron with legs of 1e50 m is accepted, and legs of 1e100 m and 1e200 m each throw a `RangeError`.

**In[9]:=**
```ts
const attempt = (leg) => {
  try {
    convexHull([[0, 0, 0], [leg, 0, 0], [0, leg, 0], [0, 0, leg]]);
    return 'accepted';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const fine = attempt(1e50);
const large = attempt(1e100);
const larger = attempt(1e200);
assert.equal(fine, 'accepted');
assert.equal(large, 'RangeError: invalid convex hull centroid');
assert.equal(larger, 'RangeError: massProperties: convexPolyhedron is degenerate (zero volume)');
console.log(fine);
console.log(large);
console.log(larger);
```
**Out[9]=**
```text
accepted
RangeError: invalid convex hull centroid
RangeError: massProperties: convexPolyhedron is degenerate (zero volume)
```

An asymmetric hull is centred, but its axes are not principal. A dynamic body with the default mass frame rejects it, and `massFrame: 'automatic'` accepts it. The volume of this tetrahedron is 1 m^3.

**In[10]:=**
```ts
const shape = convexHull([[0, 0, 0], [1, 0, 0], [0, 2, 0], [0, 0, 3]]);
const world = createWorld({ dims: 3 });
const plain = addBody(world, { type: 'dynamic' });
let rejected = 'accepted';
try {
  addCollider(world, plain, { shape, density: 1 });
} catch (e) {
  rejected = e.name + ': ' + e.message;
}
const fitted = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
addCollider(world, fitted, { shape, density: 1 });
const mass = getMass(world, fitted);
const notPrincipal = rejected.startsWith('RangeError: compound axes must be principal inertia axes');
assert.equal(notPrincipal, true);
assert.ok(Math.abs(mass - 1) < 1e-9);
console.log(notPrincipal, mass.toFixed(6));
```
**Out[10]=**
```text
true 1.000000
```

The coplanar test does not scale with the cloud. A tetrahedron with legs of 5e-5 m is a valid solid, but it throws; build it at a larger scale. See [PhysJS #281](https://github.com/danielsimonjr/PhysJS/issues/281).

**In[11]:=**
```ts
const attempt = (leg) => {
  try {
    return convexHull([[0, 0, 0], [leg, 0, 0], [0, leg, 0], [0, 0, leg]]).vertices.length + ' vertices';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const larger = attempt(2e-4);
const smaller = attempt(5e-5);
assert.equal(larger, '4 vertices');
assert.equal(smaller, 'RangeError: convexHull requires at least four noncoplanar points');
console.log(larger);
console.log(smaller);
```
**Out[11]=**
```text
4 vertices
RangeError: convexHull requires at least four noncoplanar points
```

## See Also

See [`convexPolygon`](convexPolygon.md) for the 2-D counterpart, [`roundedConvexHull`](roundedConvexHull.md) for a sphere-swept hull, [`frustumHull`](frustumHull.md) for a hull from a view frustum, [`principalCompound`](../world/principalCompound.md) for hulls with other principal axes, [`validateShape`](validateShape.md) for standalone shape checks, and [`addCollider`](../world/addCollider.md) for insertion.

[`convexPolygon`](convexPolygon.md) · [`roundedConvexHull`](roundedConvexHull.md) · [`frustumHull`](frustumHull.md) · [`principalCompound`](../world/principalCompound.md) · [`validateShape`](validateShape.md) · [`addCollider`](../world/addCollider.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L163`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/shapes.ts#L163)

<!-- END GENERATED -->
