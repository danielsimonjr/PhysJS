[PhysJS Reference](../../index.md) / [Collision](index.md) / roundedPolygon

# roundedPolygon

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:48`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shapes.ts#L48)

**Usage**

```ts
roundedPolygon(vertices, borderRadius)
```

`roundedPolygon(vertices, borderRadius)` takes a convex, counter-clockwise 2-D polygon core, sweeps a disc of radius `borderRadius` in metres over it, and returns the `roundedPolygon` descriptor with `vertices` re-expressed so the centre of area of the swept solid sits at the local origin.

## Import

```ts
import { roundedPolygon } from '@danielsimonjr/physjs';
```

## Details

- `vertices` takes at least three points of two finite numbers each (m); each row may be a `number[]` or a numeric typed array. `borderRadius` is a positive finite number (m): the radius of the disc swept over the core.
- The return value is `{ type: 'roundedPolygon', borderRadius, vertices }`. Each output vertex is a new `number[]` equal to `v - vertices[0] - centroid`, so pairwise offsets between vertices survive the translation and the centre of area of the swept solid becomes the local origin. The swept area is the core polygon plus edge strips of width `r` plus the circular sectors at the corners. The centroid is measured relative to `vertices[0]`, so a polygon far from the origin (1e8 m) keeps its dimension differences to full precision.
- The input is copied: mutating the source rows (typed arrays included) after the call does not change the returned vertices.
- The kernel check runs after the parameter checks and rejects a non-convex or clockwise order: every consecutive turn must be strictly to the left (collinear consecutive points reject) and the turns must add up to exactly one revolution. Both failures throw `RangeError: polygon.vertices must be a convex polygon in counter-clockwise order`.
- Parameter checks throw a `TypeError` naming the parameter for a wrong type (fewer than three points, a row that is not two numbers) and a `RangeError` for a non-finite component or a `borderRadius` that is not `a finite number > 0`. A core whose moment integrals overflow at huge coordinates throws `RangeError: invalid rounded polygon centroid` before the descriptor is returned.
- The returned vertices satisfy the centring rule that `addCollider` enforces on `roundedPolygon` shapes. Inserting the raw input vertices throws `RangeError: roundedPolygon must be centred on its centroid; it is at [...]` unless the raw polygon happens to be centred - always pass the vertices as returned.
- A core that is already centred on the centre of area of its swept solid returns vertices equal to the input values.
- The function is 2-D: `addCollider` integrates the swept area by default, `massModel: 'core'` measures the unswept core polygon, and the query companions `raycast`, `projectPoint`, `pointQuery` and `overlap` measure the curved border directly. For a 3-D solid use `roundedTriangle` (exactly three points) or `roundedConvexHull` (at least four points); both share this centring contract and the same `SHAPES` validation.

### TypeScript signatures

```ts
function roundedPolygon(vertices: RoundedPolygonShape["vertices"], borderRadius: number): RoundedPolygonShape
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getCollider, raycast, roundedPolygon } from '@danielsimonjr/physjs';
```

### Basic Examples

A rectangle core centred on the body origin returns its vertices unchanged, with the border radius carried onto the descriptor.

**In[1]:=**
```ts
const shape = roundedPolygon([[-1, -2], [1, -2], [1, 2], [-1, 2]], 0.5);
console.log(JSON.stringify([shape.type, shape.borderRadius, shape.vertices.map((v) => v.map((x) => Number(x.toFixed(3))))]));
```
**Out[1]=**
```text
["roundedPolygon",0.5,[[-1,-2],[1,-2],[1,2],[-1,2]]]
```

An asymmetric right-triangle core moves so the centre of area of the disc-swept solid sits at the origin.

**In[2]:=**
```ts
const tri = roundedPolygon([[0, 0], [3, 0], [0, 4]], 0.5);
console.log(JSON.stringify(tri.vertices.map((v) => v.map((x) => Number(x.toFixed(3))))));
```
**Out[2]=**
```text
[[-1.004,-1.427],[1.996,-1.427],[-1.004,2.573]]
```

### Scope

The solid is the core plus a border of width r: a swept rectangle and the equivalent rounded polygon measure the same mass.

**In[3]:=**
```ts
const poly = roundedPolygon([[-1, -2], [1, -2], [1, 2], [-1, 2]], 0.5);
const rect = { type: 'roundedRectangle', halfExtents: [1, 2], borderRadius: 0.5 };
const mass = (shape) => {
  const w = createWorld({ dims: 2 });
  const h = addCollider(w, addBody(w, { type: 'static' }), { shape, density: 1 });
  return getCollider(w, h).mass;
};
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
console.log(JSON.stringify([detached, Number(shape.vertices[0][0].toFixed(3)), source[0][1]]));
```
**Out[4]=**
```text
[true,-1.004,10]
```

### Properties and Relations

The centring contract: raw input vertices reject at insertion, the returned vertices insert cleanly.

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
console.log(JSON.stringify([rejected.startsWith('RangeError') && rejected.includes('must be centred'), getCollider(w, h).mass > 0]));
```
**Out[5]=**
```text
[true,true]
```

Queries measure the swept border, not the core: a ray at the corner reports the disc-swept surface point and its radial normal.

**In[6]:=**
```ts
const shape = roundedPolygon([[-1, -2], [1, -2], [1, 2], [-1, 2]], 0.5);
const w = createWorld({ dims: 2 });
addCollider(w, addBody(w, { type: 'static' }), { shape, density: 1 });
const hit = raycast(w, [3, 2.3], [-1, 0]);
console.log(JSON.stringify([Number(hit.distance.toFixed(2)), hit.point.map((x) => Number(x.toFixed(2))), hit.normal.map((x) => Number(x.toFixed(1)))]));
```
**Out[6]=**
```text
[1.6,[1.4,2.3,0],[0.8,0.6,0]]
```

### Possible Issues

Clockwise order and a concave core each fail the kernel check with the same error.

**In[7]:=**
```ts
const attempt = (vertices) => {
  try {
    roundedPolygon(vertices, 0.5);
    console.log('accepted');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([[0, 0], [0, 4], [3, 0]]);
attempt([[0, 0], [4, 0], [4, 4], [2, 2], [0, 4]]);
```
**Out[7]=**
```text
RangeError: polygon.vertices must be a convex polygon in counter-clockwise order
RangeError: polygon.vertices must be a convex polygon in counter-clockwise order
```

Parameter checks and the centroid finiteness check each report their own rule.

**In[8]:=**
```ts
const attempt = (vertices, borderRadius) => {
  try {
    roundedPolygon(vertices, borderRadius);
    console.log('accepted');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt([[0, 0], [1, 0]], 0.5);
attempt([[0, 0], [1e150, 0], [0, 1e150]], 0.5);
attempt([[0, 0], [1, 0], [0, NaN]], 0.5);
attempt([[0, 0], [3, 0], [0, 4]], 0);
```
**Out[8]=**
```text
TypeError: roundedPolygon.vertices must be an array of at least 3 points; got [0,0,1,0]
RangeError: invalid rounded polygon centroid
RangeError: roundedPolygon.vertices[2][1] must be a finite number; got NaN
RangeError: roundedPolygon.borderRadius must be a finite number > 0; got 0
```

## See Also

See [`roundedTriangle`](roundedTriangle.md) for the 3-D solid triangle on exactly three points, [`roundedConvexHull`](roundedConvexHull.md) for the sphere-swept 3-D hull, [`validateShape`](validateShape.md) for standalone shape checks, [`addCollider`](addCollider.md) for insertion, and [`raycast`](raycast.md) for queries against the curved border.

[`roundedTriangle`](roundedTriangle.md) · [`roundedConvexHull`](roundedConvexHull.md) · [`validateShape`](validateShape.md) · [`addCollider`](../world/addCollider.md) · [`raycast`](raycast.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L48`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shapes.ts#L48)

<!-- END GENERATED -->
