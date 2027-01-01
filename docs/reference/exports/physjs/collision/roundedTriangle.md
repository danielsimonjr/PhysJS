[PhysJS Reference](../../index.md) / [Collision](index.md) / roundedTriangle

# roundedTriangle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:74`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/shapes.ts#L74)

**Usage**

```ts
roundedTriangle(vertices, borderRadius)
```

`roundedTriangle(vertices, borderRadius)` sweeps a sphere of radius `borderRadius` in metres over a zero-thickness triangle core and returns the `roundedTriangle` shape descriptor, with `vertices` translated so the centre of volume of the swept two-sided solid sits at the local origin. The function does not rotate the triangle.

## Import

```ts
import { roundedTriangle } from '@danielsimonjr/physjs';
```

## Details

- `vertices` takes exactly three points of three finite numbers each (m); each row may be a `number[]` or a typed array such as `Float64Array`, but the outer list must be a plain array. `borderRadius` is a positive finite number (m): the radius of the sphere swept over the core. The vertices can be in either winding order, because the solid has two sides.
- A non-number component throws `TypeError: roundedTriangle.vertices[i][k] must be a number; got ...`. A non-finite component throws `RangeError: roundedTriangle.vertices[i][k] must be a finite number; got NaN`. A non-positive or non-finite radius throws `RangeError: roundedTriangle.borderRadius must be a finite number > 0; got 0`. Fewer than three points throws `TypeError: roundedTriangle.vertices must be an array of at least 3 points; got ...`. More than three points pass the parameter checks and fail the kernel check with `RangeError: roundedTriangle requires exactly three vertices`.
- The return value is `{ type: 'roundedTriangle', borderRadius, vertices }`. Each output vertex is a new `number[]` equal to `v - vertices[0] - centroidFromFirst`, in the input order. The translation keeps the offsets between vertices, to within rounding. The centroid is measured relative to the first vertex, so a core far from the origin (1e8 m) keeps its edge lengths. The input is not mutated.
- The swept solid is the core grown by `borderRadius` on both sides: the slab on each face is `r` thick, each of the three edges sweeps a semicircular rim of radius `r`, and the spherical vertex patches together make one full sphere of radius `r`. At density 1 the mass is the volume `2*A*r + (pi/2)*P*r^2 + (4*pi/3)*r^3` for core area `A` and perimeter `P`. Reordering the vertices does not change the solid.
- By default `addCollider` integrates the two-sided swept volume, so mass is proportional to `density` and grows with `borderRadius`. `massModel: 'core'` treats the collider as a surface: `mass` is 0, `inertia` is [0, 0, 0] and `contributesMass` is false, so the body must get its mass from another source. `principalCompound` rejects a list that has only this core-only part with `RangeError: compound needs finite positive mass`.
- A collinear core, or a core with two coincident points, passes the parameter checks but fails with `RangeError: rounded core has a degenerate face`. Three coincident points throw `RangeError: invalid rounded core size`. A radius so large that the moment integrals overflow throws `RangeError: invalid rounded hull mass properties`.
- The returned vertices satisfy the centring rule that `addCollider` applies to a `roundedTriangle` by default. Raw input vertices throw `RangeError: roundedTriangle must be centred on its centroid; it is at [...]` unless the raw triangle is already centred. `massModel: 'core'` skips this check.
- Centring does not align the axes. On a dynamic body with the default mass frame, `addCollider` also throws a `RangeError` when the local axes are not principal inertia axes, as for a scalene right triangle. Use `principalCompound` with `addColliders`, or a body with `massFrame: 'automatic'`, for such a triangle.
- The function is 3-D. `roundedConvexHull` builds the sphere-swept hull of a cloud of four or more points, and `roundedPolygon` builds the disc-swept 2-D polygon; both centre their vertices in the same way. The zero-thickness `triangle` descriptor is a surface: its collider reports `mass` 0 and `contributesMass` false whatever the density, and it has no centring rule. The queries `raycast`, `projectPoint`, `pointQuery` and `overlap` measure the swept surface of a rounded triangle.

### TypeScript signatures

```ts
function roundedTriangle(vertices: RoundedTriangleShape["vertices"], borderRadius: number): RoundedTriangleShape
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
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
assert.equal(tri.type, 'roundedTriangle');
assert.equal(tri.borderRadius, 0.5);
assert.equal(tri.vertices.length, 3);
assert.ok(drift < 1e-12);
console.log(JSON.stringify([tri.type, tri.borderRadius, tri.vertices.length, drift < 1e-12]));
```
**Out[1]=**
```text
["roundedTriangle",0.5,3,true]
```

The collider integrates the two-sided swept volume. Rays from 4 m on each side of the plate both hit the swept surface after 3.5 m.

**In[2]:=**
```ts
const tri = roundedTriangle([[1, 0, 0], [-0.5, 0, -Math.sqrt(3) / 2], [-0.5, 0, Math.sqrt(3) / 2]], 0.5);
const w = createWorld({ dims: 3 });
const h = addCollider(w, addBody(w, { type: 'static' }), { shape: tri, density: 1 });
const c = getCollider(w, h);
const r = 0.5, area = (3 * Math.sqrt(3)) / 4, perimeter = 3 * Math.sqrt(3);
const swept = 2 * area * r + (Math.PI / 2) * perimeter * r ** 2 + ((4 * Math.PI) / 3) * r ** 3;
const down = raycast(w, [0, 4, 0], [0, -1, 0]).distance;
const up = raycast(w, [0, -4, 0], [0, 1, 0]).distance;
assert.ok(Math.abs(c.mass - swept) < 1e-9);
assert.ok(Math.abs(down - 3.5) < 1e-6);
assert.ok(Math.abs(up - 3.5) < 1e-6);
console.log(JSON.stringify([Math.abs(c.mass - swept) < 1e-9, Math.abs(down - 3.5) < 1e-6, Math.abs(up - 3.5) < 1e-6]));
```
**Out[2]=**
```text
[true,true,true]
```

### Scope

The centring is measured from the first vertex, so a core written at 1e8 m keeps its edge lengths of 3 m and 4 m and lands near the local origin.

**In[3]:=**
```ts
const far = roundedTriangle([[1e8, 0, 0], [1e8 + 3, 0, 0], [1e8, 4, 0]], 0.3);
const x = far.vertices[1][0] - far.vertices[0][0];
const y = far.vertices[2][1] - far.vertices[0][1];
const near = far.vertices.every((v) => v.every((c) => Math.abs(c) < 4));
assert.ok(Math.abs(x - 3) < 1e-9);
assert.ok(Math.abs(y - 4) < 1e-9);
assert.equal(near, true);
console.log(JSON.stringify([Math.abs(x - 3) < 1e-9, Math.abs(y - 4) < 1e-9, near]));
```
**Out[3]=**
```text
[true,true,true]
```

The rounded solid carries mass; the zero-thickness `triangle` descriptor is a surface whose collider reports zero mass and does not contribute mass.

**In[4]:=**
```ts
const raw = [[1, 0, 0], [-0.5, 0, -Math.sqrt(3) / 2], [-0.5, 0, Math.sqrt(3) / 2]];
const tri = roundedTriangle(raw, 0.5);
const w = createWorld({ dims: 3 });
const h1 = addCollider(w, addBody(w, { type: 'static' }), { shape: { type: 'triangle', vertices: raw }, density: 1 });
const h2 = addCollider(w, addBody(w, { type: 'static' }), { shape: tri, density: 1 });
const flat = getCollider(w, h1);
const solid = getCollider(w, h2);
assert.equal(flat.mass, 0);
assert.equal(flat.contributesMass, false);
assert.ok(solid.mass > 0);
console.log(JSON.stringify([tri.type, flat.mass === 0, flat.contributesMass === false, solid.mass > 0]));
```
**Out[4]=**
```text
["roundedTriangle",true,true,true]
```

### Properties and Relations

With `massModel: 'core'` the collider reports zero mass and does not contribute mass, and the body keeps its explicit mass of 9 kg.

**In[5]:=**
```ts
const tri = roundedTriangle([[0, 0, 0], [3, 0, 0], [0, 2, 0]], 0.25);
const w = createWorld({ dims: 3 });
const b = addBody(w, { type: 'dynamic', mass: 9 });
const h = addCollider(w, b, { shape: tri, density: 1, massModel: 'core' });
const c = getCollider(w, h);
assert.equal(c.mass, 0);
assert.equal(c.contributesMass, false);
assert.equal(getMass(w, b), 9);
console.log(JSON.stringify([c.mass === 0, c.contributesMass === false, getMass(w, b) === 9]));
```
**Out[5]=**
```text
[true,true,true]
```

The centring rule: addCollider rejects the raw input vertices and accepts the returned vertices.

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
const offCentre = rejected.startsWith('RangeError: roundedTriangle must be centred on its centroid');
const { mass } = getCollider(w, h);
assert.equal(offCentre, true);
assert.ok(mass > 0);
console.log(JSON.stringify([offCentre, mass > 0]));
```
**Out[6]=**
```text
[true,true]
```

The vertex set defines the solid: colliders built from the returned triangle and from its reordered vertices have the same inertia.

**In[7]:=**
```ts
const tri = roundedTriangle([[1, 0, 0], [-0.5, 0, -Math.sqrt(3) / 2], [-0.5, 0, Math.sqrt(3) / 2]], 0.5);
const w = createWorld({ dims: 3 });
const h1 = addCollider(w, addBody(w, { type: 'static' }), { shape: tri, density: 1 });
const h2 = addCollider(w, addBody(w, { type: 'static' }), { shape: { ...tri, vertices: [tri.vertices[2], tri.vertices[1], tri.vertices[0]] }, density: 1 });
const i1 = getCollider(w, h1).inertia;
const i2 = getCollider(w, h2).inertia;
const same = i1.map((x, k) => Math.abs(x - i2[k]) < 1e-6);
assert.deepEqual(same, [true, true, true]);
console.log(JSON.stringify(same));
```
**Out[7]=**
```text
[true,true,true]
```

### Possible Issues

The vertex count is checked twice: at least three points by the parameter rule, exactly three by the kernel.

**In[8]:=**
```ts
const messages = [];
const attempt = (vertices) => {
  try {
    roundedTriangle(vertices, 0.25);
    messages.push('accepted');
  } catch (e) {
    messages.push(e.name + ': ' + e.message);
  }
};
attempt([[0, 0, 0], [3, 0, 0]]);
attempt([[0, 0, 0], [3, 0, 0], [0, 2, 0], [1, 1, 1]]);
assert.deepEqual(messages, [
  'TypeError: roundedTriangle.vertices must be an array of at least 3 points; got [0,0,0,3,0,0]',
  'RangeError: roundedTriangle requires exactly three vertices',
]);
console.log(messages.join('\n'));
```
**Out[8]=**
```text
TypeError: roundedTriangle.vertices must be an array of at least 3 points; got [0,0,0,3,0,0]
RangeError: roundedTriangle requires exactly three vertices
```

A non-finite component and a non-positive radius each fail their own rule.

**In[9]:=**
```ts
const messages = [];
const attempt = (vertices, borderRadius) => {
  try {
    roundedTriangle(vertices, borderRadius);
    messages.push('accepted');
  } catch (e) {
    messages.push(e.name + ': ' + e.message);
  }
};
attempt([[0, 0, 0], [1, 0, 0], [0, NaN, 0]], 0.2);
attempt([[0, 0, 0], [3, 0, 0], [0, 2, 0]], 0);
assert.deepEqual(messages, [
  'RangeError: roundedTriangle.vertices[2][1] must be a finite number; got NaN',
  'RangeError: roundedTriangle.borderRadius must be a finite number > 0; got 0',
]);
console.log(messages.join('\n'));
```
**Out[9]=**
```text
RangeError: roundedTriangle.vertices[2][1] must be a finite number; got NaN
RangeError: roundedTriangle.borderRadius must be a finite number > 0; got 0
```

Collinear or coincident points do not make a valid core: the mesh build rejects them after the parameter checks.

**In[10]:=**
```ts
const messages = [];
const attempt = (vertices) => {
  try {
    roundedTriangle(vertices, 0.25);
    messages.push('accepted');
  } catch (e) {
    messages.push(e.name + ': ' + e.message);
  }
};
attempt([[0, 0, 0], [1, 0, 0], [2, 0, 0]]);
attempt([[0, 0, 0], [0, 0, 0], [0, 2, 0]]);
attempt([[5, 0, 0], [5, 0, 0], [5, 0, 0]]);
assert.deepEqual(messages, [
  'RangeError: rounded core has a degenerate face',
  'RangeError: rounded core has a degenerate face',
  'RangeError: invalid rounded core size',
]);
console.log(messages.join('\n'));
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
let message = 'accepted';
try {
  roundedTriangle([[0, 0, 0], [3, 0, 0], [0, 2, 0]], 1e200);
} catch (e) {
  message = e.name + ': ' + e.message;
}
assert.equal(message, 'RangeError: invalid rounded hull mass properties');
console.log(message);
```
**Out[11]=**
```text
RangeError: invalid rounded hull mass properties
```

## See Also

See [`roundedConvexHull`](roundedConvexHull.md) for the sphere-swept hull of a cloud of four or more points, [`roundedPolygon`](roundedPolygon.md) for the disc-swept 2-D polygon, [`validateShape`](validateShape.md) for standalone shape checks, [`addCollider`](../world/addCollider.md) for insertion, and [`raycast`](raycast.md) for queries against the swept surface.

[`roundedConvexHull`](roundedConvexHull.md) · [`roundedPolygon`](roundedPolygon.md) · [`validateShape`](validateShape.md) · [`addCollider`](../world/addCollider.md) · [`raycast`](raycast.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L74`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/shapes.ts#L74)

<!-- END GENERATED -->
