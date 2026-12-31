[PhysJS Reference](../../index.md) / [Collision](index.md) / roundedTriangle

# roundedTriangle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:69`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shapes.ts#L69)

**Usage**

```ts
roundedTriangle(vertices, borderRadius)
```

`roundedTriangle(vertices, borderRadius)` sweeps a sphere of radius `borderRadius` in metres over a zero-thickness triangle core, builds the `roundedTriangle` shape descriptor, and returns it with `vertices` re-expressed so the centre of volume of the swept two-sided solid sits at the local origin, in the input orientation.

## Import

```ts
import { roundedTriangle } from '@danielsimonjr/physjs';
```

## Details

- `vertices` takes exactly three points of three finite numbers each (m); each row may be a `number[]` or a numeric typed array, but the outer list must be a plain array. `borderRadius` is a positive finite number (m): the radius of the sphere swept over the core. A non-number component throws `TypeError: roundedTriangle.vertices[i][k] must be a number; got ...`; a non-finite component throws `RangeError: roundedTriangle.vertices[i][k] must be a finite number; got NaN`; and a non-positive or non-finite radius throws `RangeError: roundedTriangle.borderRadius must be a finite number > 0; got 0`. Fewer than three points throws `TypeError: roundedTriangle.vertices must be an array of at least 3 points; got ...` before geometry; more than three passes the parameter checks and fails the kernel check with `RangeError: roundedTriangle requires exactly three vertices`.
- The return value is `{ type: 'roundedTriangle', borderRadius, vertices }`. Each output vertex is a new `number[]` equal to `v - vertices[0] - centroidFromFirst`, the centring that `addCollider` enforces: the centre of volume of the swept solid becomes the local origin, pairwise offsets between vertices survive the translation, and the centroid is measured relative to the first vertex, so a core far from the origin (1e8 m) keeps its edge lengths to full precision. The input is not mutated.
- The swept solid is the core grown by `borderRadius` on both sides: the material slab on either face is `r` thick, each of the three edges sweeps a semicircular rim of radius `r`, and the spherical vertex patches tile one full sphere of radius `r`. At density 1 the volume is `2*A*r + (pi/2)*P*r^2 + (4*pi/3)*r^3` for core area `A` and perimeter `P`. Reordering the vertices does not change the solid, because the mesh carries both windings.
- By default `addCollider` integrates the two-sided swept volume, so mass scales with `density` and with `borderRadius`. `massModel: 'core'` switches the collider to a core-only surface: `mass` 0, `inertia` [0, 0, 0] and `contributesMass` false, matching the captured Rapier `roundTriangle` references, so the body must carry the core mass itself; `principalCompound` then rejects the core-only part with `RangeError: compound needs finite positive mass`.
- A collinear or partially coincident core passes the parameter checks but fails with `RangeError: rounded core has a degenerate face`; three coincident points throw `RangeError: invalid rounded core size`; and a radius so large that the moment integrals overflow throws `RangeError: invalid rounded hull mass properties`.
- The returned vertices satisfy the centring rule that `addCollider` enforces on `roundedTriangle` shapes. Feeding the raw input vertices back throws `RangeError: roundedTriangle must be centred on its centroid; it is at [...]` unless the raw triangle happens to be centred — always pass the vertices as returned.
- The function is 3-D. `roundedConvexHull` builds the sphere-swept hull of a four-or-more-point cloud, `roundedPolygon` the disc-swept 2-D polygon, and the zero-thickness `triangle` descriptor a surface whose collider reports `mass` 0 and `contributesMass` false whatever the density; all three share this centring contract and the same `SHAPES` validation. The query companions `raycast`, `projectPoint`, `pointQuery` and `overlap` measure the swept surface directly.

### TypeScript signatures

```ts
function roundedTriangle(vertices: RoundedTriangleShape["vertices"], borderRadius: number): RoundedTriangleShape
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getCollider, getMass, raycast, roundedTriangle } from '@danielsimonjr/physjs';
```

### Basic Examples

A symmetric equilateral core returns a `roundedTriangle` descriptor whose pairwise vertex offsets match the input triangle.

**In[1]:=**
```ts
const raw = [[1, 0, 0], [-0.5, 0, -Math.sqrt(3) / 2], [-0.5, 0, Math.sqrt(3) / 2]];
const tri = roundedTriangle(raw, 0.5);
let drift = 0;
for (let i = 0; i < 3; i++)
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 3; k++)
      drift = Math.max(drift, Math.abs(tri.vertices[j][k] - tri.vertices[i][k] - (raw[j][k] - raw[i][k])));
console.log(JSON.stringify([tri.type, tri.borderRadius, tri.vertices.length, drift < 1e-12]));
```
**Out[1]=**
```text
["roundedTriangle",0.5,3,true]
```

The collider integrates the two-sided swept volume, and rays from both sides of the plate hit the swept surface at symmetric distances.

**In[2]:=**
```ts
const tri = roundedTriangle([[1, 0, 0], [-0.5, 0, -Math.sqrt(3) / 2], [-0.5, 0, Math.sqrt(3) / 2]], 0.5);
const w = createWorld({ dims: 3 });
const h = addCollider(w, addBody(w, { type: 'static' }), { shape: tri, density: 1 });
const c = getCollider(w, h);
const area = (3 * Math.sqrt(3)) / 4, perimeter = 3 * Math.sqrt(3);
const swept = area + (Math.PI * perimeter) / 8 + Math.PI / 6;
const down = raycast(w, [0, 4, 0], [0, -1, 0]).distance;
const up = raycast(w, [0, -4, 0], [0, 1, 0]).distance;
console.log(JSON.stringify([Math.abs(c.mass - swept) < 1e-9, Math.abs(down - 3.5) < 1e-4, Math.abs(up - 3.5) < 1e-4]));
```
**Out[2]=**
```text
[true,true,true]
```

### Scope

The centring is measured from the first vertex, so a core written at 1e8 m keeps its edge lengths exactly and lands near the local origin.

**In[3]:=**
```ts
const far = roundedTriangle([[1e8, 0, 0], [1e8 + 3, 0, 0], [1e8, 4, 0]], 0.3);
const x = far.vertices[1][0] - far.vertices[0][0];
const y = far.vertices[2][1] - far.vertices[0][1];
console.log(JSON.stringify([Math.abs(x - 3) < 1e-9, Math.abs(y - 4) < 1e-9]));
```
**Out[3]=**
```text
[true,true]
```

The rounded solid carries mass; the zero-thickness `triangle` descriptor is a surface whose collider reports zero mass and stops contributing mass.

**In[4]:=**
```ts
const raw = [[1, 0, 0], [-0.5, 0, -Math.sqrt(3) / 2], [-0.5, 0, Math.sqrt(3) / 2]];
const tri = roundedTriangle(raw, 0.5);
const w = createWorld({ dims: 3 });
const h1 = addCollider(w, addBody(w, { type: 'static' }), { shape: { type: 'triangle', vertices: raw }, density: 1 });
const h2 = addCollider(w, addBody(w, { type: 'static' }), { shape: tri, density: 1 });
console.log(JSON.stringify([tri.type, getCollider(w, h1).mass === 0, getCollider(w, h1).contributesMass === false, getCollider(w, h2).mass > 0]));
```
**Out[4]=**
```text
["roundedTriangle",true,true,true]
```

### Properties and Relations

The `massModel: 'core'` convention: the collider reports zero mass and stops contributing mass, and the body keeps the explicit core mass.

**In[5]:=**
```ts
const tri = roundedTriangle([[0, 0, 0], [3, 0, 0], [0, 2, 0]], 0.25);
const w = createWorld({ dims: 3 });
const b = addBody(w, { type: 'dynamic', mass: 9 });
const h = addCollider(w, b, { shape: tri, density: 1, massModel: 'core' });
const c = getCollider(w, h);
console.log(JSON.stringify([c.mass === 0, c.contributesMass === false, getMass(w, b) === 9]));
```
**Out[5]=**
```text
[true,true,true]
```

The centring contract: raw input vertices reject at insertion, the returned vertices insert cleanly.

**In[6]:=**
```ts
const raw = [[0, 0, 0], [3, 0, 0], [0, 2, 0]];
const tri = roundedTriangle(raw, 0.25);
const w = createWorld({ dims: 3 });
const b = addBody(w, { type: 'static' });
let rejected = '';
try {
  addCollider(w, b, { shape: { ...tri, vertices: raw }, density: 1 });
} catch (e) {
  rejected = e.name + ': ' + e.message;
}
const h = addCollider(w, b, { shape: tri, density: 1 });
console.log(JSON.stringify([rejected.startsWith('RangeError') && rejected.includes('must be centred on its centroid'), getCollider(w, h).mass > 0]));
```
**Out[6]=**
```text
[true,true]
```

The vertex set defines the solid: colliders built from the returned triangle and from its reordered vertices share the same principal inertia.

**In[7]:=**
```ts
const tri = roundedTriangle([[1, 0, 0], [-0.5, 0, -Math.sqrt(3) / 2], [-0.5, 0, Math.sqrt(3) / 2]], 0.5);
const w = createWorld({ dims: 3 });
const h1 = addCollider(w, addBody(w, { type: 'static' }), { shape: tri, density: 1 });
const h2 = addCollider(w, addBody(w, { type: 'static' }), { shape: { ...tri, vertices: [tri.vertices[2], tri.vertices[1], tri.vertices[0]] }, density: 1 });
const i1 = getCollider(w, h1).inertia;
const i2 = getCollider(w, h2).inertia;
console.log(JSON.stringify(i1.map((x, k) => Math.abs(x - i2[k]) < 1e-6)));
```
**Out[7]=**
```text
[true,true,true]
```

### Possible Issues

The vertex count is checked twice: at least three points by the parameter rule, exactly three by the kernel.

**In[8]:=**
```ts
const attempt = (vertices) => {
  try {
    roundedTriangle(vertices, 0.25);
    console.log('accepted');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([[0, 0, 0], [3, 0, 0]]);
attempt([[0, 0, 0], [3, 0, 0], [0, 2, 0], [1, 1, 1]]);
```
**Out[8]=**
```text
TypeError: roundedTriangle.vertices must be an array of at least 3 points; got [0,0,0,3,0,0]
RangeError: roundedTriangle requires exactly three vertices
```

A non-finite component and a non-positive radius each fail their own rule.

**In[9]:=**
```ts
const attempt = (vertices, borderRadius) => {
  try {
    roundedTriangle(vertices, borderRadius);
    console.log('accepted');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([[0, 0, 0], [1, 0, 0], [0, NaN, 0]], 0.2);
attempt([[0, 0, 0], [3, 0, 0], [0, 2, 0]], 0);
```
**Out[9]=**
```text
RangeError: roundedTriangle.vertices[2][1] must be a finite number; got NaN
RangeError: roundedTriangle.borderRadius must be a finite number > 0; got 0
```

Collinear or coincident cores have no swept solid: the mesh build rejects them after the parameter checks.

**In[10]:=**
```ts
const attempt = (vertices) => {
  try {
    roundedTriangle(vertices, 0.25);
    console.log('accepted');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([[0, 0, 0], [1, 0, 0], [2, 0, 0]]);
attempt([[0, 0, 0], [0, 0, 0], [0, 2, 0]]);
attempt([[5, 0, 0], [5, 0, 0], [5, 0, 0]]);
```
**Out[10]=**
```text
RangeError: rounded core has a degenerate face
RangeError: rounded core has a degenerate face
RangeError: invalid rounded core size
```

A radius so large that the moment integrals overflow rejects the triangle before a collider is built.

**In[11]:=**
```ts
try {
  roundedTriangle([[0, 0, 0], [3, 0, 0], [0, 2, 0]], 1e200);
  console.log('accepted');
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[11]=**
```text
RangeError: invalid rounded hull mass properties
```

## See Also

See [`roundedConvexHull`](roundedConvexHull.md) for the sphere-swept hull of a four-or-more-point cloud, [`roundedPolygon`](roundedPolygon.md) for the disc-swept 2-D polygon, [`validateShape`](validateShape.md) for standalone shape checks, [`addCollider`](addCollider.md) for insertion, and [`raycast`](raycast.md) for queries against the swept surface.

[`roundedConvexHull`](roundedConvexHull.md) · [`roundedPolygon`](roundedPolygon.md) · [`validateShape`](validateShape.md) · [`addCollider`](../world/addCollider.md) · [`raycast`](raycast.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L69`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shapes.ts#L69)

<!-- END GENERATED -->
