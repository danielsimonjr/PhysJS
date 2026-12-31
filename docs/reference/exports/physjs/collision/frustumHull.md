[PhysJS Reference](../../index.md) / [Collision](index.md) / frustumHull

# frustumHull

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/hull.ts:163`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/hull.ts#L163)

**Usage**

```ts
frustumHull(bottomRadius, topRadius, height, sides?)
```

`frustumHull(bottomRadius, topRadius, height, sides?)` returns a solid convex-polyhedron shape approximating a right circular frustum with the base ring at radius `bottomRadius`, the top ring at radius `topRadius` `height` m above it, and `sides` straight sides, centred so the world origin sits at the volume centroid.

## Import

```ts
import { frustumHull } from '@danielsimonjr/physjs';
```

## Details

- The geometry is a `sides`-gonal frustum: parallel regular polygon rings of circumradius `bottomRadius` and `topRadius` on a shared y axis, `height` m apart in SI units, y up. A zero `topRadius` produces a cone with a single apex vertex; equal radii produce a regular `sides`-gonal prism, the polygonal approximation of a cylinder.
- The result is `{ type: 'convexPolyhedron', vertices }` with no `indices`. Consumers derive the convex hull and its triangulated faces from the vertex list, so mass properties, raycasts and support queries come from the polygonal solid, not an ideal circle.
- The origin is the volume centroid: the base ring sits at `-y` below it and the top ring at `height - y` above it, where `y = height * (a^2 + 2ab + 3b^2) / (4 * (a^2 + ab + b^2))` measured from the base toward the top (a = `bottomRadius`, b = `topRadius`). The formula gives `height/4` for a cone and `height/2` for equal radii.
- Vertex order: `sides` base-ring vertices `[a*cos(2*pi*i/sides), -y, a*sin(2*pi*i/sides)]`, then the top ring with the same angles at radius `b`, or one apex vertex `[0, height - y, 0]` when `b` is zero. Total: `2*sides` vertices for a frustum, `sides + 1` for a cone.
- `sides` defaults to 24 and must be a safe integer in `3..4096`. Throws `RangeError` when `bottomRadius <= 0`, `topRadius < 0`, `height <= 0`, any of the three is not finite, or `sides` fails that range check. `topRadius` of exactly 0 is the only zero radius accepted.
- Place the shape with `addCollider` in a 3-D world. Mass properties come from the polygonal cross-sections, so with small `sides` the solid is noticeably faceted: `sides = 4` gives square cross-sections of half-diagonal 1, and a prism of base polygon area times `height`; the cone mass is exactly one third of that.
- Related shapes can be built independently: `convexDecomposition` produces compound hulls from arbitrary meshes, while `frustumHull` builds one analytic solid directly.

### TypeScript signatures

```ts
function frustumHull(bottomRadius: number, topRadius: number, height: number, sides?: number): ConvexPolyhedronShape
```

## Examples

Additional imports for these examples

```ts
import { createWorld, addBody, addCollider, frustumHull, getMass, pointQuery, raycastAll } from '@danielsimonjr/physjs';
```

### Basic Examples

A 6-sided frustum returns a convex-polyhedron shape with 12 vertices and no index array; omitting the top radius yields a 25-vertex cone at the default 24 sides.

**In[1]:=**
```ts
const frustum = frustumHull(2, 1, 3, 6);
console.log(frustum.type, frustum.vertices.length, frustum.indices === undefined);
console.log(frustumHull(1, 0, 4).vertices.length);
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
console.log(Math.min(...ys), Math.max(...ys), Math.max(...ys) - Math.min(...ys));
```
**Out[2]=**
```text
-2 2 4
```

A zero top radius gives eight base-ring vertices plus one apex vertex on the y axis.

**In[3]:=**
```ts
const cone = frustumHull(1, 0, 4, 8);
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
console.log(getMass(world, body).toFixed(6));
```
**Out[4]=**
```text
8.000000
```

### Scope

`sides` defaults to 24 and spans 3 to 4096: three rings of vertices for a frustum, sides plus one apex for a cone.

**In[5]:=**
```ts
console.log(frustumHull(2, 1, 3).vertices.length, frustumHull(1, 0.5, 2, 3).vertices.length, frustumHull(1, 0.5, 1, 4096).vertices.length);
```
**Out[5]=**
```text
48 6 8192
```

Inside a 3-D world the flat top face of the prism sits at y = 1, so a downward ray from y = 4 lands after 3 m, and point queries reach the solid only inside its hull.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: frustumHull(1, 1, 2, 4), density: 1 });
const hit = raycastAll(world, [0, 4, 0], [0, -1, 0])[0];
console.log(hit.distance.toFixed(6));
console.log(pointQuery(world, [0, 0, 0]).length, pointQuery(world, [2, 0, 0]).length);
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
console.log(Math.min(...ys).toFixed(12), Math.max(...ys).toFixed(12), (Math.max(...ys) - Math.min(...ys)).toFixed(12));
```
**Out[7]=**
```text
-1.178571428571 1.821428571429 3.000000000000
```

A cone is the topRadius-0 special case and carries exactly one third of the prism mass over the same base polygon and height.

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
console.log(prism.toFixed(6), cone.toFixed(6), (prism / cone).toFixed(6));
```
**Out[8]=**
```text
6.000000 2.000000 3.000000
```

### Possible Issues

The end faces are regular polygons, not discs: a straight ray entering inside the ring circle but outside the diamond cross-section of a 4-sided frustum misses it, while a ray inside the hull hits the flat top.

**In[9]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: frustumHull(1, 1, 2, 4), density: 1 });
console.log(raycastAll(world, [0.8, 4, 0.1], [0, -1, 0])[0].distance.toFixed(6));
console.log(raycastAll(world, [0.95, 4, 0.2], [0, -1, 0]).length);
```
**Out[9]=**
```text
3.000000
0
```

Validation rejects a zero base radius, a negative top radius, a zero or non-finite height, and a side count outside 3 to 4096, all with RangeError before any vertex is generated.

**In[10]:=**
```ts
const attempt = (run) => {
  try {
    run();
  } catch (e) {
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

## See Also

See [`createWorld`](createWorld.md) for the world that hosts the shape, [`pointQuery`](pointQuery.md) for point-containment queries against it, [`castRayOnShape`](castRayOnShape.md) for a standalone ray against one shape, and [`convexDecomposition`](convexDecomposition.md) for hulls built from arbitrary meshes.

[`createWorld`](../world/createWorld.md) · [`pointQuery`](pointQuery.md) · [`castRayOnShape`](castRayOnShape.md) · [`convexDecomposition`](convexDecomposition.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/hull.ts#L163`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/hull.ts#L163)

<!-- END GENERATED -->
