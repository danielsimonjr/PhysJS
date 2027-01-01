[PhysJS Reference](../../index.md) / [Collision](index.md) / roundedPolygon

# roundedPolygon

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:53`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/shapes.ts#L53)

**Usage**

```ts
roundedPolygon(vertices, borderRadius)
```

`roundedPolygon(vertices, borderRadius)` takes a convex, counter-clockwise 2-D polygon core, sweeps a disc of radius `borderRadius` in metres over it, and returns the `roundedPolygon` descriptor with `vertices` translated so the centre of area of the swept region sits at the local origin.

## Import

```ts
import { roundedPolygon } from '@danielsimonjr/physjs';
```

## Details

- `vertices` is a plain array of at least three points of two finite numbers each (m); each row may be a `number[]` or a typed array such as `Float64Array`. `borderRadius` is a positive finite number (m): the radius of the disc swept over the core.
- The return value is `{ type: 'roundedPolygon', borderRadius, vertices }`. Each output vertex is a new `number[]` equal to `v - vertices[0] - centroid`, where `centroid` is measured from `vertices[0]`. The translation keeps the offsets between vertices, to within rounding, and the centre of area of the swept region becomes the local origin. Because the work is relative to a vertex, a polygon far from the origin keeps its local precision.
- The swept area is the core polygon, plus an edge strip of width `borderRadius` along each edge, plus a circular sector at each corner. For core area `A` and perimeter `P` it is `A + P*r + pi*r^2`.
- The input is copied: mutating the source rows (typed arrays included) after the call does not change the returned vertices.
- The kernel check runs after the parameter checks and rejects a non-convex or clockwise order: every consecutive turn must be strictly to the left (collinear consecutive points are rejected) and the turns must add up to one revolution. Both failures throw `RangeError: polygon.vertices must be a convex polygon in counter-clockwise order`. The message says `polygon`, not `roundedPolygon`.
- Parameter checks throw a `TypeError` that names the parameter for a wrong type or length (fewer than three points, a row that is not two numbers), and a `RangeError` for a non-finite component or a `borderRadius` that is not `a finite number > 0`. A core so large that its centroid integral overflows throws `RangeError: invalid rounded polygon centroid`.
- The returned vertices satisfy the centring rule that `addCollider` applies to a `roundedPolygon` by default. Raw input vertices throw `RangeError: roundedPolygon must be centred on its centroid; it is at [...]` unless the raw polygon is already centred. `massModel: 'core'` skips this check. `massModel: 'firstVertex'` also skips it, but it accepts only a polygon with three vertices.
- A core that is already centred on the centre of area of its swept region returns vertices equal to the input values, to within rounding.
- The function is 2-D. `addCollider` integrates the swept area by default, and `massModel: 'core'` measures the unswept core polygon. The queries `raycast`, `projectPoint`, `pointQuery` and `overlap` measure the curved border. For a 3-D solid use `roundedTriangle` (exactly three points) or `roundedConvexHull` (at least four points); both centre their vertices in the same way.

### TypeScript signatures

```ts
function roundedPolygon(vertices: RoundedPolygonShape["vertices"], borderRadius: number): RoundedPolygonShape
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, raycast, roundedPolygon } from '@danielsimonjr/physjs';
```

### Basic Examples

A rectangle core that is centred on the local origin keeps its vertices, and the descriptor carries the border radius of 0.5 m.

**In[1]:=**
```ts
const shape = roundedPolygon([[-1, -2], [1, -2], [1, 2], [-1, 2]], 0.5);
const json = JSON.stringify([shape.type, shape.borderRadius, shape.vertices.map((v) => v.map((x) => Number(x.toFixed(3))))]);
assert.deepEqual(JSON.parse(json), ['roundedPolygon', 0.5, [[-1, -2], [1, -2], [1, 2], [-1, 2]]]);
console.log(json);
```
**Out[1]=**
```text
["roundedPolygon",0.5,[[-1,-2],[1,-2],[1,2],[-1,2]]]
```

An asymmetric right-triangle core moves so the centre of area of the swept region sits at the origin. The corner at the right angle moves to about (-1.004, -1.427), not to (-1, -4/3), because the border changes the centroid.

**In[2]:=**
```ts
const tri = roundedPolygon([[0, 0], [3, 0], [0, 4]], 0.5);
const area = 12 + Math.PI / 4;
const cx = (12 + (3 * (Math.PI - Math.atan2(4, 3))) / 8) / area;
const cy = (17 + (4 * (Math.PI - Math.atan2(3, 4))) / 8) / area;
assert.ok(Math.abs(tri.vertices[0][0] + cx) < 1e-9);
assert.ok(Math.abs(tri.vertices[0][1] + cy) < 1e-9);
const json = JSON.stringify(tri.vertices.map((v) => v.map((x) => Number(x.toFixed(3)))));
assert.deepEqual(JSON.parse(json), [[-1.004, -1.427], [1.996, -1.427], [-1.004, 2.573]]);
console.log(json);
```
**Out[2]=**
```text
[[-1.004,-1.427],[1.996,-1.427],[-1.004,2.573]]
```

### Scope

The solid is the core plus a border of width r: a rounded rectangle and the equivalent rounded polygon have the same mass, 14 + pi/4 at density 1.

**In[3]:=**
```ts
const poly = roundedPolygon([[-1, -2], [1, -2], [1, 2], [-1, 2]], 0.5);
const rect = { type: 'roundedRectangle', halfExtents: [1, 2], borderRadius: 0.5 };
const mass = (shape) => {
  const w = createWorld({ dims: 2 });
  const h = addCollider(w, addBody(w, { type: 'static' }), { shape, density: 1 });
  return getCollider(w, h).mass;
};
assert.ok(Math.abs(mass(poly) - (14 + Math.PI / 4)) < 1e-9);
assert.ok(Math.abs(mass(poly) - mass(rect)) < 1e-9);
console.log(JSON.stringify([poly.type, Number(mass(poly).toFixed(4)), Math.abs(mass(poly) - mass(rect)) < 1e-9]));
```
**Out[3]=**
```text
["roundedPolygon",14.7854,true]
```

Typed-array rows are valid input, and the output rows are new plain arrays detached from the source.

**In[4]:=**
```ts
const source = [[0, 0], [3, 0], [0, 4]].map((v) => Float64Array.from(v));
const shape = roundedPolygon(source, 0.5);
source[0].fill(10);
const detached = shape.vertices.every((v) => Array.isArray(v) && v.every(Number.isFinite));
const x = Number(shape.vertices[0][0].toFixed(3));
assert.equal(detached, true);
assert.equal(x, -1.004);
assert.equal(source[0][1], 10);
console.log(JSON.stringify([detached, x, source[0][1]]));
```
**Out[4]=**
```text
[true,-1.004,10]
```

### Properties and Relations

The centring rule: addCollider rejects the raw input vertices and accepts the returned vertices.

**In[5]:=**
```ts
const shape = roundedPolygon([[0, 0], [3, 0], [0, 4]], 0.5);
const w = createWorld({ dims: 2 });
const b = addBody(w, { type: 'static' });
let rejected = '';
try {
  addCollider(w, b, { shape: { ...shape, vertices: [[0, 0], [3, 0], [0, 4]] }, density: 1 });
} catch (e) {
  rejected = e.name + ': ' + e.message;
}
const h = addCollider(w, b, { shape, density: 1 });
const offCentre = rejected.startsWith('RangeError: roundedPolygon must be centred on its centroid');
const { mass } = getCollider(w, h);
assert.equal(offCentre, true);
assert.ok(Math.abs(mass - (12 + Math.PI / 4)) < 1e-9);
console.log(JSON.stringify([offCentre, mass > 0]));
```
**Out[5]=**
```text
[true,true]
```

Queries measure the swept border, not the core: a ray at the corner hits the rounded surface after 1.6 m and reports its radial normal (0.8, 0.6).

**In[6]:=**
```ts
const shape = roundedPolygon([[-1, -2], [1, -2], [1, 2], [-1, 2]], 0.5);
const w = createWorld({ dims: 2 });
addCollider(w, addBody(w, { type: 'static' }), { shape, density: 1 });
const hit = raycast(w, [3, 2.3], [-1, 0]);
assert.ok(Math.abs(hit.distance - 1.6) < 1e-9);
const json = JSON.stringify([Number(hit.distance.toFixed(2)), hit.point.map((x) => Number(x.toFixed(2))), hit.normal.map((x) => Number(x.toFixed(1)))]);
assert.deepEqual(JSON.parse(json), [1.6, [1.4, 2.3, 0], [0.8, 0.6, 0]]);
console.log(json);
```
**Out[6]=**
```text
[1.6,[1.4,2.3,0],[0.8,0.6,0]]
```

### Possible Issues

Clockwise order and a concave core each fail the kernel check with the same error.

**In[7]:=**
```ts
const messages = [];
const attempt = (vertices) => {
  try {
    roundedPolygon(vertices, 0.5);
    messages.push('accepted');
  } catch (e) {
    messages.push(e.name + ': ' + e.message);
  }
};
attempt([[0, 0], [0, 4], [3, 0]]);
attempt([[0, 0], [4, 0], [4, 4], [2, 2], [0, 4]]);
const expected = 'RangeError: polygon.vertices must be a convex polygon in counter-clockwise order';
assert.deepEqual(messages, [expected, expected]);
console.log(messages.join('\n'));
```
**Out[7]=**
```text
RangeError: polygon.vertices must be a convex polygon in counter-clockwise order
RangeError: polygon.vertices must be a convex polygon in counter-clockwise order
```

Parameter checks and the centroid finiteness check each report their own rule.

**In[8]:=**
```ts
const messages = [];
const attempt = (vertices, borderRadius) => {
  try {
    roundedPolygon(vertices, borderRadius);
    messages.push('accepted');
  } catch (e) {
    messages.push(e.name + ': ' + e.message);
  }
};
attempt([[0, 0], [1, 0]], 0.5);
attempt([[0, 0], [1e150, 0], [0, 1e150]], 0.5);
attempt([[0, 0], [1, 0], [0, NaN]], 0.5);
attempt([[0, 0], [3, 0], [0, 4]], 0);
assert.deepEqual(messages, [
  'TypeError: roundedPolygon.vertices must be an array of at least 3 points; got [0,0,1,0]',
  'RangeError: invalid rounded polygon centroid',
  'RangeError: roundedPolygon.vertices[2][1] must be a finite number; got NaN',
  'RangeError: roundedPolygon.borderRadius must be a finite number > 0; got 0',
]);
console.log(messages.join('\n'));
```
**Out[8]=**
```text
TypeError: roundedPolygon.vertices must be an array of at least 3 points; got [0,0,1,0]
RangeError: invalid rounded polygon centroid
RangeError: roundedPolygon.vertices[2][1] must be a finite number; got NaN
RangeError: roundedPolygon.borderRadius must be a finite number > 0; got 0
```

## See Also

See [`roundedTriangle`](roundedTriangle.md) for the 3-D solid triangle on exactly three points, [`roundedConvexHull`](roundedConvexHull.md) for the sphere-swept 3-D hull, [`validateShape`](validateShape.md) for standalone shape checks, [`addCollider`](../world/addCollider.md) for insertion, and [`raycast`](raycast.md) for queries against the curved border.

[`roundedTriangle`](roundedTriangle.md) · [`roundedConvexHull`](roundedConvexHull.md) · [`validateShape`](validateShape.md) · [`addCollider`](../world/addCollider.md) · [`raycast`](raycast.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L53`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/shapes.ts#L53)

<!-- END GENERATED -->
