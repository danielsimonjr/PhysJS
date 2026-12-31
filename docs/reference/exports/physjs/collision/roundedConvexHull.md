[PhysJS Reference](../../index.md) / [Collision](index.md) / roundedConvexHull

# roundedConvexHull

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:79`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shapes.ts#L79)

**Usage**

```ts
roundedConvexHull(vertices, borderRadius)
```

`roundedConvexHull(vertices, borderRadius)` takes the convex hull of a 3-D point cloud, sweeps a sphere of radius `borderRadius` in metres over its volume, and returns the `roundedConvexPolyhedron` descriptor with `vertices` re-expressed so the centre of volume of the swept solid sits at the local origin.

## Import

```ts
import { roundedConvexHull } from '@danielsimonjr/physjs';
```

## Details

- `vertices` takes at least four points of three finite numbers each (m), and `borderRadius` is a positive finite number (m). The cloud may repeat vertices or hold interior points: the engine hulls the cloud, so only extreme points shape the solid; every input point stays in the returned `vertices` in the input order.
- The return value is `{ type: 'roundedConvexPolyhedron', borderRadius, vertices }` with no `indices`: the hull is triangulated from the cloud. Each output vertex is a new `number[]` equal to `v - vertices[0] - centroidFromFirst`, so pairwise offsets between vertices survive the translation and the centre of volume of the sphere-swept hull becomes the local origin. The centroid is measured relative to the first vertex, so a cloud far from the origin (1e8 m) keeps its dimension differences to full precision.
- The swept solid is the sharp hull grown by `borderRadius`: faces move outward by r, hull edges sweep circular sectors, and vertices sweep spherical patches. A collider built from the shape integrates this swept volume by default; `massModel: 'core'` uses the unswept sharp hull instead, so its mass and inertia do not depend on `borderRadius` and match the captured Rapier `roundConvexHull` references in the test fixtures.
- Parameter checks run before geometry. Fewer than four points throws `TypeError: roundedConvexPolyhedron.vertices must be an array of at least 4 points; got ...`; a non-number component throws `TypeError: roundedConvexPolyhedron.vertices[i][k] must be a number; got ...`; a non-finite component throws `RangeError: roundedConvexPolyhedron.vertices[i][k] must be a finite number; got NaN`; and a non-positive or non-finite radius throws `RangeError: roundedConvexPolyhedron.borderRadius must be a finite number > 0; got 0`.
- A coplanar or collinear cloud passes the parameter checks but fails the hull build with `RangeError: roundedConvexPolyhedron requires a noncoplanar hull`; a cloud whose points all coincide with the first vertex throws `RangeError: invalid rounded core size`; and a radius so large that the moment integrals overflow throws `RangeError: invalid rounded hull mass properties`.
- The returned vertices satisfy the centring rule that `addCollider` enforces on `roundedConvexPolyhedron` shapes. Feeding the raw input vertices back throws `RangeError: roundedConvexPolyhedron must be centred on its centroid; it is at [...]` unless the raw cloud happens to be centred — always pass the vertices as returned.
- The function is 3-D. Use `roundedPolygon` for a disc-swept convex polygon in the plane and `roundedTriangle` for exactly three vertices; both share this centring contract and the same `SHAPES` validation. The query companions `raycast`, `projectPoint`, `pointQuery` and `overlap` measure the swept surface directly.

### TypeScript signatures

```ts
function roundedConvexHull(vertices: RoundedConvexPolyhedronShape["vertices"], borderRadius: number): RoundedConvexPolyhedronShape
```

## Examples

Additional imports for these examples

```ts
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
console.log(JSON.stringify([hull.type, hull.borderRadius, hull.vertices.length, drift < 1e-12]));
```
**Out[1]=**
```text
["roundedConvexPolyhedron",0.5,4,true]
```

A symmetric octahedron keeps its centre: the swept surface sits at the same distances on both sides of the origin, so opposing rays report mirror distances.

**In[2]:=**
```ts
const octa = roundedConvexHull([[1.5, 0, 0], [-1.5, 0, 0], [0, 2, 0], [0, -2, 0], [0, 0, 2.5], [0, 0, -2.5]], 0.5);
const w = createWorld({ dims: 3 });
addCollider(w, addBody(w, { type: 'static' }), { shape: octa, density: 1 });
const east = raycast(w, [4, 0, 0], [-1, 0, 0]).distance;
const west = raycast(w, [-4, 0, 0], [1, 0, 0]).distance;
const down = raycast(w, [0, 4, 0], [0, -1, 0]).distance;
const up = raycast(w, [0, -4, 0], [0, 1, 0]).distance;
console.log(JSON.stringify([Math.abs(east - 2) < 1e-6, Math.abs(west - 2) < 1e-6, Math.abs(down - 1.5) < 1e-6, Math.abs(up - 1.5) < 1e-6]));
```
**Out[2]=**
```text
[true,true,true,true]
```

### Scope

The input is a point cloud, not a wireframe: interior and duplicate points are legal, and the hull of a box-corner cloud measures the same swept volume as the rounded box it fills.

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
console.log(message);
console.log(tri.type + ', ' + tri.vertices.length + ' vertices');
```
**Out[4]=**
```text
TypeError: roundedConvexPolyhedron.vertices must be an array of at least 4 points; got [0,0,0,3,0,0,0,2,0]
roundedTriangle, 3 vertices
```

### Properties and Relations

The mass convention changes the numbers, not the shape: `massModel: 'core'` measures the unswept hull (radius-independent, here exactly the octahedron volume), and the default measures the swept volume.

**In[5]:=**
```ts
const octa = roundedConvexHull([[1.5, 0, 0], [-1.5, 0, 0], [0, 2, 0], [0, -2, 0], [0, 0, 2.5], [0, 0, -2.5]], 0.5);
const mass = (options) => {
  const w = createWorld({ dims: 3 });
  const h = addCollider(w, addBody(w, { type: 'static' }), { shape: octa, density: 1, ...options });
  return getCollider(w, h).mass;
};
console.log(JSON.stringify([Math.abs(mass({ massModel: 'core' }) - 10) < 1e-6, mass({}) > mass({ massModel: 'core' })]));
```
**Out[5]=**
```text
[true,true]
```

The centring contract: raw input vertices reject at insertion, the returned vertices insert cleanly.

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
console.log(JSON.stringify([rejected.startsWith('RangeError') && rejected.includes('must be centred on its centroid'), getCollider(w, h).mass > 0]));
```
**Out[6]=**
```text
[true,true]
```

### Possible Issues

A coplanar cloud has no solid hull, coplanarity is caught after the parameter checks.

**In[7]:=**
```ts
try {
  roundedConvexHull([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], 0.5);
  console.log('accepted');
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: roundedConvexPolyhedron requires a noncoplanar hull
```

A vertex with a non-finite component and a non-positive radius each fail their own rule.

**In[8]:=**
```ts
const attempt = (vertices, borderRadius) => {
  try {
    roundedConvexHull(vertices, borderRadius);
    console.log('accepted');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([[0, 0, 0], [1, 0, 0], [0, NaN, 0], [0, 0, 3]], 0.2);
attempt([[0, 0, 0], [1, 0, 0], [0, 2, 0], [0, 0, 3]], -0.5);
```
**Out[8]=**
```text
RangeError: roundedConvexPolyhedron.vertices[2][1] must be a finite number; got NaN
RangeError: roundedConvexPolyhedron.borderRadius must be a finite number > 0; got -0.5
```

A radius so large that the moment integrals overflow rejects the hull before a collider is built.

**In[9]:=**
```ts
try {
  roundedConvexHull([[0, 0, 0], [1, 0, 0], [0, 2, 0], [0, 0, 3]], 1e200);
  console.log('accepted');
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: invalid rounded hull mass properties
```

## See Also

See [`roundedTriangle`](roundedTriangle.md) for the dedicated solid triangle on three vertices, [`roundedPolygon`](roundedPolygon.md) for the disc-swept 2-D polygon, [`validateShape`](validateShape.md) for standalone shape checks, [`addCollider`](addCollider.md) for insertion, and [`raycast`](raycast.md) for queries against the swept surface.

[`roundedTriangle`](roundedTriangle.md) · [`roundedPolygon`](roundedPolygon.md) · [`validateShape`](validateShape.md) · [`addCollider`](../world/addCollider.md) · [`raycast`](raycast.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L79`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shapes.ts#L79)

<!-- END GENERATED -->
