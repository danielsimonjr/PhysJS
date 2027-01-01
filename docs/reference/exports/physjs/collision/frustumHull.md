[PhysJS Reference](../../index.md) / [Collision](index.md) / frustumHull

# frustumHull

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/hull.ts:163`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/hull.ts#L163)

**Usage**

```ts
frustumHull(bottomRadius, topRadius, height, sides?)
```

`frustumHull(bottomRadius, topRadius, height, sides?)` returns a solid convex-polyhedron shape inscribed in a right circular frustum with the base ring at radius `bottomRadius`, the top ring at radius `topRadius` `height` m above it, and `sides` flat sides, centred so the origin of the local shape frame sits at the volume centroid.

## Import

```ts
import { frustumHull } from '@danielsimonjr/physjs';
```

## Details

- The geometry is a `sides`-gonal frustum: parallel regular polygon rings of circumradius `bottomRadius` and `topRadius` in metres on the local y axis, `height` m apart, with the top ring on the +y side. A zero `topRadius` produces a cone with a single apex vertex; equal radii produce a regular `sides`-gonal prism, the polygonal approximation of a cylinder.
- The result is `{ type: 'convexPolyhedron', vertices }` with no `indices`. Consumers derive the convex hull and its triangulated faces from the vertex list, so mass properties, raycasts and support queries come from the polygonal solid, not an ideal circle.
- The local origin is the volume centroid: the base ring sits at local height `-y` and the top ring at `height - y`, where `y = height * (a^2 + 2ab + 3b^2) / (4 * (a^2 + ab + b^2))` measured from the base toward the top (a = `bottomRadius`, b = `topRadius`). The formula gives `height/4` for a cone and `height/2` for equal radii.
- Vertex order: `sides` base-ring vertices `[a*cos(2*pi*i/sides), -y, a*sin(2*pi*i/sides)]`, with the angle in radians from +x toward +z, then the top ring with the same angles at radius `b`, or one apex vertex `[0, height - y, 0]` when `b` is zero. Total: `2*sides` vertices for a frustum, `sides + 1` for a cone.
- `sides` defaults to 24 and must be a safe integer in `3..4096`. Throws `RangeError: invalid frustum dimensions or sides` when `bottomRadius <= 0`, `topRadius < 0`, `height <= 0`, any of the three is not a finite number, or `sides` fails that range check. Only `topRadius` can be zero.
- Place the shape with `addCollider` in a 3-D world; a 2-D world rejects it with a `RangeError`. Mass properties come from the polygonal cross-sections, so with small `sides` the solid is noticeably faceted. `sides = 4` gives square cross-sections whose half-diagonal is the ring radius. The volume of a prism is the base polygon area times `height`; a cone over the same base polygon and height has one third of that volume.
- Related function: `convexDecomposition` splits a closed mesh into convex collider parts, while `frustumHull` builds one solid directly from its dimensions.

### TypeScript signatures

```ts
function frustumHull(bottomRadius: number, topRadius: number, height: number, sides?: number): ConvexPolyhedronShape
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
import { createWorld, addBody, addCollider, frustumHull, getMass, pointQuery, raycastAll } from '@danielsimonjr/physjs';
```

### Basic Examples

A 6-sided frustum returns a convex-polyhedron shape with 12 vertices and no index array; a zero top radius yields a 25-vertex cone at the default 24 sides.

**In[1]:=**
```ts
const frustum = frustumHull(2, 1, 3, 6);
assert.equal(frustum.type, 'convexPolyhedron');
assert.equal(frustum.vertices.length, 12);
assert.equal(frustum.indices, undefined);
console.log(frustum.type, frustum.vertices.length, frustum.indices === undefined);
const cone = frustumHull(1, 0, 4);
assert.equal(cone.vertices.length, 24 + 1);
console.log(cone.vertices.length);
```
**Out[1]=**
```text
convexPolyhedron 12 true
25
```

Equal radii centre the solid at the half-height, so the ring planes sit at y = -2 and y = +2.

**In[2]:=**
```ts
const cylinder = frustumHull(2, 2, 4, 6);
const ys = cylinder.vertices.map((v) => v[1]);
assert.equal(Math.min(...ys), -2);
assert.equal(Math.max(...ys), 2);
console.log(Math.min(...ys), Math.max(...ys), Math.max(...ys) - Math.min(...ys));
```
**Out[2]=**
```text
-2 2 4
```

A zero top radius gives eight base-ring vertices plus one apex vertex on the y axis. The centroid is 1 m above the base, one quarter of the 4 m height.

**In[3]:=**
```ts
const cone = frustumHull(1, 0, 4, 8);
const plain = (v) => JSON.parse(JSON.stringify(v));
assert.equal(cone.vertices.length, 8 + 1);
assert.deepEqual(plain(cone.vertices[0]), [1, -1, 0]);
assert.deepEqual(plain(cone.vertices[8]), [0, 3, 0]);
console.log(JSON.stringify(cone.vertices[0]), JSON.stringify(cone.vertices[8]));
```
**Out[3]=**
```text
[1,-1,0] [0,3,0]
```

Mass comes from the polygonal solid: a 4-sided prism of circumradius 1 and height 2 has square cross-sections of area 2, volume 4, and mass 8 at density 2.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: frustumHull(1, 1, 2, 4), density: 2 });
const mass = getMass(world, body);
const area = 2;
const volume = area * 2;
assert.equal(volume, 4);
assert.ok(Math.abs(mass - 2 * volume) < 1e-6);
assert.ok(Math.abs(mass - 8) < 1e-6);
console.log(mass.toFixed(6));
```
**Out[4]=**
```text
8.000000
```

### Scope

`sides` defaults to 24 and spans 3 to 4096: two rings of vertices for a frustum, one ring plus one apex for a cone.

**In[5]:=**
```ts
const counts = [frustumHull(2, 1, 3), frustumHull(1, 0.5, 2, 3), frustumHull(1, 0.5, 1, 4096)].map((s) => s.vertices.length);
assert.deepEqual(counts, [2 * 24, 2 * 3, 2 * 4096]);
assert.equal(frustumHull(1, 0, 2, 3).vertices.length, 3 + 1);
console.log(...counts);
```
**Out[5]=**
```text
48 6 8192
```

Inside a 3-D world the flat top face of the prism sits at y = 1, so a downward ray from y = 4 lands after 3 m. The origin is inside the hull, and a point 2 m along +x is outside.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: frustumHull(1, 1, 2, 4), density: 1 });
const hit = raycastAll(world, [0, 4, 0], [0, -1, 0])[0];
assert.ok(Math.abs(hit.distance - 3) < 1e-6);
assert.ok(Math.abs(hit.point[1] - 1) < 1e-6);
console.log(hit.distance.toFixed(6));
const inside = pointQuery(world, [0, 0, 0]).length;
const outside = pointQuery(world, [2, 0, 0]).length;
assert.equal(inside, 1);
assert.equal(outside, 0);
console.log(inside, outside);
```
**Out[6]=**
```text
3.000000
1 0
```

### Properties and Relations

The centroid offset follows the standard solid-frustum formula: for radii 2 to 1 over height 3 the base ring sits 33/28 below the origin and the top ring 3 - 33/28 above it, so the y span is the full height.

**In[7]:=**
```ts
const y = (3 * (2*2 + 2*2*1 + 3*1*1)) / (4 * (2*2 + 2*1 + 1*1));
const frustum = frustumHull(2, 1, 3, 6);
const ys = frustum.vertices.map((v) => v[1]);
const low = Math.min(...ys);
const high = Math.max(...ys);
assert.ok(Math.abs(y - 33 / 28) < 1e-12);
assert.ok(Math.abs(low + 33 / 28) < 1e-12);
assert.ok(Math.abs(high - (3 - 33 / 28)) < 1e-12);
assert.ok(Math.abs(high - low - 3) < 1e-12);
console.log(low.toFixed(12), high.toFixed(12), (high - low).toFixed(12));
```
**Out[7]=**
```text
-1.178571428571 1.821428571429 3.000000000000
```

A cone is the special case with topRadius 0. At equal density it has one third of the prism mass over the same base polygon and height.

**In[8]:=**
```ts
const measure = (shape) => {
  const world = createWorld({ dims: 3 });
  const body = addBody(world, { type: 'dynamic' });
  addCollider(world, body, { shape, density: 1 });
  return getMass(world, body);
};
const prism = measure(frustumHull(1, 1, 3, 4));
const cone = measure(frustumHull(1, 0, 3, 4));
assert.ok(Math.abs(prism - 6) < 1e-6);
assert.ok(Math.abs(cone - 2) < 1e-6);
assert.ok(Math.abs(prism / cone - 3) < 1e-6);
console.log(prism.toFixed(6), cone.toFixed(6), (prism / cone).toFixed(6));
```
**Out[8]=**
```text
6.000000 2.000000 3.000000
```

### Possible Issues

The end faces are regular polygons, not discs: a vertical ray inside the ring circle but outside the diamond cross-section of a 4-sided prism misses it, while a ray inside the hull hits the flat top after 3 m.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: frustumHull(1, 1, 2, 4), density: 1 });
assert.ok(Math.hypot(0.95, 0.2) < 1);
const inside = raycastAll(world, [0.8, 4, 0.1], [0, -1, 0]);
const corner = raycastAll(world, [0.95, 4, 0.2], [0, -1, 0]);
assert.ok(Math.abs(inside[0].distance - 3) < 1e-6);
assert.equal(corner.length, 0);
console.log(inside[0].distance.toFixed(6));
console.log(corner.length);
```
**Out[9]=**
```text
3.000000
0
```

Validation rejects a zero base radius, a negative top radius, a zero or non-finite height, and a side count that is not an integer from 3 to 4096, all with the same `RangeError` before any vertex is generated.

**In[10]:=**
```ts
const errors = [];
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    errors.push(e.name + ': ' + e.message);
    console.log(e.name);
  }
};
attempt(() => frustumHull(0, 1, 2));
attempt(() => frustumHull(1, -0.5, 2));
attempt(() => frustumHull(1, 1, 0));
attempt(() => frustumHull(1, 1, NaN));
attempt(() => frustumHull(1, 1, 2, 2));
attempt(() => frustumHull(1, 1, 2, 3.5));
attempt(() => frustumHull(1, 1, 2, 4097));
assert.equal(errors.length, 7);
assert.ok(errors.every((text) => text === 'RangeError: invalid frustum dimensions or sides'));
```
**Out[10]=**
```text
RangeError
RangeError
RangeError
RangeError
RangeError
RangeError
RangeError
```

Finite radii so large that their squares overflow, or so small that their squares become zero, pass validation but give `NaN` heights. The error appears only when the shape is used.

**In[11]:=**
```ts
const shape = frustumHull(1e200, 1, 1, 4);
assert.ok(Number.isNaN(shape.vertices[0][1]));
assert.ok(Number.isNaN(frustumHull(1e-200, 1e-200, 1, 4).vertices[0][1]));
console.log(shape.vertices[0][1]);
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
let text = 'no error';
try {
  addCollider(world, body, { shape, density: 1 });
} catch (e) {
  text = e.name + ': ' + e.message;
}
assert.equal(text, 'RangeError: convexPolyhedron.vertices[0][1] must be a finite number; got NaN');
console.log(text);
```
**Out[11]=**
```text
NaN
RangeError: convexPolyhedron.vertices[0][1] must be a finite number; got NaN
```

## See Also

See [`createWorld`](../world/createWorld.md) for the world that hosts the shape, [`pointQuery`](pointQuery.md) for point-containment queries against it, [`castRayOnShape`](castRayOnShape.md) for a standalone ray against one shape, and [`convexDecomposition`](convexDecomposition.md) for convex parts built from a closed mesh.

[`createWorld`](../world/createWorld.md) · [`pointQuery`](pointQuery.md) · [`castRayOnShape`](castRayOnShape.md) · [`convexDecomposition`](convexDecomposition.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/hull.ts#L163`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/hull.ts#L163)

<!-- END GENERATED -->
