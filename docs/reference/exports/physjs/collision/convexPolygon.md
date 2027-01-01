[PhysJS Reference](../../index.md) / [Collision](index.md) / convexPolygon

# convexPolygon

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:133`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/shapes.ts#L133)

**Usage**

```ts
convexPolygon(points)
```

`convexPolygon(points)` computes the convex hull of a 2-D point cloud and returns a `polygon` shape descriptor. The vertices are counter-clockwise and are translated so that the area centroid of the hull is the local origin. The function does not rotate the cloud.

## Import

```ts
import { convexPolygon } from '@danielsimonjr/physjs';
```

## Details

- `points` is a plain array of at least three points of two finite numbers each (m). Each point may be a `number[]` or a typed array such as `Float64Array`. The points can be in any order, and the cloud may hold interior, collinear and repeated points. The input is not mutated.
- The return value is `{ type: 'polygon', vertices }`, with new arrays. `vertices` holds only the corners of the hull. Interior points, repeated points and points along an edge are dropped, so the number of vertices can be less than the number of points, and a vertex does not keep its input index.
- The origin of the result is the centroid of the hull area, not the mean of the points. The function works relative to the first point, so a cloud far from the origin keeps its local precision. The centroid itself is not returned: subtract an output vertex from its input corner to get it.
- A corner stays only when the sine of its turn is greater than 1e-12. This rule removes the nearly straight corners that rounding can leave in a rotated grid of points.
- The points are checked before the geometry. An argument that is not a plain array throws `TypeError: points must be an array of points`. Fewer than three points throws `RangeError: points needs at least 3 points; got 2`. A point of the wrong length or with a component that is not a number throws a `TypeError` that names the point. A non-finite component throws `RangeError: points[1][1] must be a finite number; got NaN`.
- Points that are all on one line, or that all coincide, throw `RangeError: convexPolygon requires at least three noncollinear points`. A triangle that is almost flat, or whose coordinates are so small that the products of its edges underflow, throws the same error. Coordinates so large that the area integrals overflow throw `RangeError: invalid convex polygon centroid`. Still larger coordinates, which overflow the products of the edges, throw the noncollinear error.
- The result satisfies the centring rule of `addCollider`. A `polygon` with the raw points throws `RangeError: polygon must be centred on its centroid; it is at [...]` unless it is already centred. A planar body uses only the polar moment, so an asymmetric polygon needs no axis alignment.
- `roundedPolygon` also centres its vertices, but it takes a core that is already convex and counter-clockwise and does not compute a hull. `convexHull` is the 3-D counterpart of this function.

### TypeScript signatures

```ts
function convexPolygon(points: readonly NumericInput[]): PolygonShape
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyAngularImpulse, convexPolygon, createWorld, getAngularVelocity, getMass, roundedPolygon, worldPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

Six unordered points, with one interior point and one point on an edge, give the four corners of a 4 m by 2 m rectangle about its centroid.

**In[1]:=**
```ts
const shape = convexPolygon([[10, 20], [14, 20], [12, 21], [12, 20], [14, 22], [10, 22]]);
assert.equal(shape.type, 'polygon');
assert.deepEqual(shape.vertices, [[-2, -1], [2, -1], [2, 1], [-2, 1]]);
console.log(shape.type, JSON.stringify(shape.vertices));
```
**Out[1]=**
```text
polygon [[-2,-1],[2,-1],[2,1],[-2,1]]
```

A clockwise right triangle comes back counter-clockwise. Its centroid was at [2, 1], one third of each leg from the right angle.

**In[2]:=**
```ts
const shape = convexPolygon([[0, 0], [0, 3], [6, 0]]);
const [a, b, c] = shape.vertices;
const doubleArea = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
assert.deepEqual(shape.vertices, [[-2, -1], [4, -1], [-2, 2]]);
assert.equal(doubleArea, 18);
console.log(JSON.stringify(shape.vertices));
console.log(doubleArea > 0);
```
**Out[2]=**
```text
[[-2,-1],[4,-1],[-2,2]]
true
```

### Scope

The input order has no effect, and rows can be typed arrays. A different first point changes only the rounding.

**In[3]:=**
```ts
const corners = [[0, 0], [3, 0], [4, 2], [1, 3]];
const mixed = [corners[2], corners[0], corners[3], corners[1]].map((p) => new Float64Array(p));
const first = convexPolygon(corners).vertices;
const second = convexPolygon(mixed).vertices;
const drift = Math.max(...first.flatMap((v, i) => v.map((x, k) => Math.abs(x - second[i][k]))));
assert.equal(second.length, 4);
assert.ok(drift < 1e-12);
console.log(second.length, drift < 1e-12);
```
**Out[3]=**
```text
4 true
```

A cloud at 1e9 m keeps the exact shape, because the function works relative to the first point.

**In[4]:=**
```ts
const far = 1e9;
const shape = convexPolygon([[far, far], [far + 4, far], [far + 4, far + 2], [far, far + 2]]);
assert.deepEqual(shape.vertices, [[-2, -1], [2, -1], [2, 1], [-2, 1]]);
console.log(JSON.stringify(shape.vertices));
```
**Out[4]=**
```text
[[-2,-1],[2,-1],[2,1],[-2,1]]
```

### Properties and Relations

The result goes directly into `addCollider`. A 4 m by 2 m rectangle of density 2 has a mass of 16 kg and a polar moment of 80/3 kg m^2, so an angular impulse of 80/3 N m s gives 1 rad/s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: convexPolygon([[10, 20], [14, 22], [14, 20], [10, 22]]), density: 2 });
applyAngularImpulse(world, body, [80 / 3]);
const mass = getMass(world, body);
const [spin] = getAngularVelocity(world, body);
assert.ok(Math.abs(mass - 16) < 1e-9);
assert.ok(Math.abs(spin - 1) < 1e-9);
console.log(mass.toFixed(6), spin.toFixed(6));
```
**Out[5]=**
```text
16.000000 1.000000
```

The centring rule: `addCollider` rejects the raw rectangle and accepts the returned one.

**In[6]:=**
```ts
const raw = [[10, 20], [14, 20], [14, 22], [10, 22]];
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic' });
let rejected = 'accepted';
try {
  addCollider(world, body, { shape: { type: 'polygon', vertices: raw }, density: 1 });
} catch (e) {
  rejected = e.name + ': ' + e.message;
}
addCollider(world, body, { shape: convexPolygon(raw), density: 1 });
const mass = getMass(world, body);
assert.equal(rejected, 'RangeError: polygon must be centred on its centroid; it is at [12,21]');
assert.ok(Math.abs(mass - 8) < 1e-9);
console.log(rejected);
console.log(mass.toFixed(6));
```
**Out[6]=**
```text
RangeError: polygon must be centred on its centroid; it is at [12,21]
8.000000
```

Use the vertices as the core of a `roundedPolygon`, which needs convex counter-clockwise vertices and does not compute the hull itself.

**In[7]:=**
```ts
const cloud = [[0, 0], [2, 1], [4, 0], [4, 2], [0, 2]];
const core = convexPolygon(cloud);
const rounded = roundedPolygon(core.vertices, 0.25);
assert.equal(core.vertices.length, 4);
assert.equal(rounded.type, 'roundedPolygon');
assert.equal(rounded.vertices.length, 4);
assert.equal(rounded.borderRadius, 0.25);
console.log(rounded.type, rounded.vertices.length, rounded.borderRadius);
```
**Out[7]=**
```text
roundedPolygon 4 0.25
```

### Possible Issues

Too few points, collinear points and a non-finite component each throw a `RangeError` with their own message.

**In[8]:=**
```ts
const messages = [];
const attempt = (points) => {
  try {
    convexPolygon(points);
    messages.push('accepted');
  } catch (e) {
    messages.push(e.name + ': ' + e.message);
  }
};
attempt([[0, 0], [1, 0]]);
attempt([[0, 0], [1, 0], [2, 0]]);
attempt([[0, 0], [1, NaN], [0, 1]]);
assert.deepEqual(messages, [
  'RangeError: points needs at least 3 points; got 2',
  'RangeError: convexPolygon requires at least three noncollinear points',
  'RangeError: points[1][1] must be a finite number; got NaN',
]);
console.log(messages.join('\n'));
```
**Out[8]=**
```text
RangeError: points needs at least 3 points; got 2
RangeError: convexPolygon requires at least three noncollinear points
RangeError: points[1][1] must be a finite number; got NaN
```

Very large coordinates fail in two ways. A right triangle with legs of 1e100 m is accepted, legs of 1e154 m overflow the area integrals, and legs of 1e200 m overflow the corner test.

**In[9]:=**
```ts
const attempt = (leg) => {
  try {
    convexPolygon([[0, 0], [leg, 0], [0, leg]]);
    return 'accepted';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const fine = attempt(1e100);
const large = attempt(1e154);
const larger = attempt(1e200);
assert.equal(fine, 'accepted');
assert.equal(large, 'RangeError: invalid convex polygon centroid');
assert.equal(larger, 'RangeError: convexPolygon requires at least three noncollinear points');
console.log(fine);
console.log(large);
console.log(larger);
```
**Out[9]=**
```text
accepted
RangeError: invalid convex polygon centroid
RangeError: convexPolygon requires at least three noncollinear points
```

A concave outline is filled. An L-shaped outline of 3 m^2 becomes a hull of 3.5 m^2, so the mass at density 1 is 3.5 kg.

**In[10]:=**
```ts
const outline = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]];
const shape = convexPolygon(outline);
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape, density: 1 });
const mass = getMass(world, body);
const outlineArea = outline.reduce((sum, [x, y], i) => {
  const [u, v] = outline[(i + 1) % outline.length];
  return sum + (x * v - u * y) / 2;
}, 0);
assert.equal(outlineArea, 3);
assert.equal(shape.vertices.length, 5);
assert.ok(Math.abs(mass - 3.5) < 1e-9);
console.log(shape.vertices.length, mass.toFixed(6));
```
**Out[10]=**
```text
5 3.500000
```

The authored position is lost. Get the centroid from one corner and put the body there; the corner is then at [10, 20] again.

**In[11]:=**
```ts
const corner = [10, 20];
const shape = convexPolygon([corner, [14, 20], [14, 22], [10, 22]]);
// Vertices do not keep input indices. This corner has the least x and y of the hull.
const local = shape.vertices.find(([x, y]) => x < 0 && y < 0);
const centroid = [corner[0] - local[0], corner[1] - local[1]];
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', position: centroid });
addCollider(world, body, { shape, density: 1 });
const placed = worldPoint(world, body, local);
assert.deepEqual(centroid, [12, 21]);
assert.deepEqual(placed, [10, 20]);
console.log(JSON.stringify(centroid), JSON.stringify(placed));
```
**Out[11]=**
```text
[12,21] [10,20]
```

## See Also

See [`convexHull`](convexHull.md) for the 3-D counterpart, [`roundedPolygon`](roundedPolygon.md) for a disc-swept polygon, [`validateShape`](validateShape.md) for standalone shape checks, and [`addCollider`](../world/addCollider.md) for insertion.

[`convexHull`](convexHull.md) · [`roundedPolygon`](roundedPolygon.md) · [`validateShape`](validateShape.md) · [`addCollider`](../world/addCollider.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L133`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/shapes.ts#L133)

<!-- END GENERATED -->
