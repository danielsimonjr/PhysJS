[PhysJS Reference](../../index.md) / [Collision](index.md) / validateShape

# validateShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shapes.ts#L30)

**Usage**

```ts
validateShape(shape)
```

`validateShape(shape)` checks one collision shape descriptor against its `SHAPES` catalog row: a known type, exactly that row's parameter set, every number within its rule, and the shape kernel's own geometric check; it returns undefined for a valid shape and never mutates the input.

## Import

```ts
import { validateShape } from '@danielsimonjr/physjs';
```

## Details

- The check runs against the `SHAPES` row for `shape.type`. It rejects an unknown type, any key not in the row (`type` plus the row's parameter names), an omitted required parameter, and a parameter outside its rule.
- Lengths are metres: `radius`, `halfHeight`, `halfExtents`, `vertices` and `borderRadius`. Normals for `halfSpace` and `halfSpace2d` are nonzero direction vectors; the kernel normalizes them, so the scale carries no unit.
- Rules by row: `radius`, `halfHeight`, `halfExtents` and `borderRadius` must be a finite number > 0; `vertices` and `normal` must be finite numbers. Rules are table-driven from `VALUE_RULES`, so every parameter names its rule in the error message.
- Any array-like view is accepted where the row asks for an array: plain arrays and typed arrays such as `Float64Array`. A `DataView` is rejected.
- After the numeric checks, the type's kernel run its own geometric check. A `polygon` or `roundedPolygon` vertex loop must be convex and counter-clockwise (total turning 2*pi). A `triangle` needs three non-collinear vertices; a `segment2d` needs two distinct vertices. A `halfSpace` normal must be nonzero. An indexed `convexPolyhedron` must triangulate all vertices (`indices.length === 2 * vertices.length - 4`), index safe integers in range, avoid duplicate and coplanar vertices, and wind each face outward. A `roundedTriangle` needs exactly three vertices and a nonzero finite core; a `roundedCone` needs finite positive mass properties.
- The parameter and kernel checks throw `TypeError` (wrong type, wrong length, unknown field) or `RangeError` (unknown type, out-of-rule number, failed geometry) and both name the parameter, for example `box.halfExtents[1]`. Nothing is assigned before every check passes, so a failed call leaves its caller untouched.
- The check is local to the descriptor: the dimension lives on the catalog row, and no world is read. `addCollider` runs the same check and then rejects a shape whose row dimension differs from the world, so use `validateShape` as the world-independent dry run.
- Related: `roundedPolygon`, `roundedTriangle` and `roundedConvexHull` validate their own shape through this function before they center the vertices, and `SHAPES` is the catalog the check reads.

### TypeScript signatures

```ts
function validateShape(shape: ShapeDescriptor): void
```

## Examples

Additional imports for these examples

```ts
import { SHAPES, addBody, addCollider, createWorld, validateShape } from '@danielsimonjr/physjs';
```

### Basic Examples

Valid shapes pass and the call returns undefined.

**In[1]:=**
```ts
const shapes = [
  { type: 'sphere', radius: 0.5 },
  { type: 'box', halfExtents: [1, 2, 3] },
  { type: 'capsule', radius: 0.25, halfHeight: 1 },
];
console.log(shapes.every((shape) => validateShape(shape) === undefined));
```
**Out[1]=**
```text
true
```

A missing parameter, a wrong-length array and an unknown type each throw, naming the parameter.

**In[2]:=**
```ts
const attempt = (shape) => {
  try {
    validateShape(shape);
  } catch (e) {
    console.log(`${e.name}: ${e.message}`);
  }
};
attempt({ type: 'sphere' });
attempt({ type: 'box', halfExtents: [1, 2] });
attempt({ type: 'torus' });
```
**Out[2]=**
```text
TypeError: sphere.radius must be a number; got undefined
TypeError: box.halfExtents must be an array of 3 numbers; got [1,2]
RangeError: shape type must be one of cylinder, cone, convexPolyhedron, sphere, box, capsule, circle, rectangle, capsule2d, polygon, roundedBox, roundedCylinder, roundedCone, roundedTriangle, roundedConvexPolyhedron, roundedRectangle, roundedPolygon, triangle, segment2d, halfSpace, halfSpace2d; got torus
```

### Scope

The check is world-independent: a 2-D descriptor validates standalone, and the world-dimension check belongs to addCollider.

**In[3]:=**
```ts
const shape = { type: 'rectangle', halfExtents: [1, 2] };
validateShape(shape);
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
try {
  addCollider(world, body, { shape, density: 1 });
} catch (e) {
  console.log(e.message);
}
```
**Out[3]=**
```text
rectangle is a 2-D shape; this world is 3-D
```

Typed arrays are accepted, and an optional parameter such as `indices` may be omitted.

**In[4]:=**
```ts
validateShape({ type: 'box', halfExtents: new Float64Array([1, 1, 1]) });
validateShape({
  type: 'convexPolyhedron',
  vertices: [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
});
console.log('typed arrays and optional indices accepted');
```
**Out[4]=**
```text
typed arrays and optional indices accepted
```

### Properties and Relations

addCollider runs the same check on every add, before any world state changes.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
try {
  addCollider(world, body, { shape: { type: 'sphere', radius: 0 }, density: 1 });
} catch (e) {
  console.log(`${e.name}: ${e.message}`);
}
addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
console.log('collider added');
```
**Out[5]=**
```text
RangeError: sphere.radius must be a finite number > 0; got 0
collider added
```

The accepted types and error wording come from the SHAPES catalog itself.

**In[6]:=**
```ts
const types = SHAPES.map((row) => row.type).join(', ');
try {
  validateShape({ type: 'torus' });
} catch (e) {
  console.log(e.message === `shape type must be one of ${types}; got torus`);
}
```
**Out[6]=**
```text
true
```

### Possible Issues

Non-object input, an unknown field and a zero half-space normal all throw.

**In[7]:=**
```ts
const attempt = (shape) => {
  try {
    validateShape(shape);
  } catch (e) {
    console.log(`${e.name}: ${e.message}`);
  }
};
attempt(null);
attempt({ type: 'capsule', radius: 1, halfHeight: 1, height: 3 });
attempt({ type: 'halfSpace', normal: [0, 0, 0] });
```
**Out[7]=**
```text
TypeError: shape must be an object; got null
TypeError: capsule shape has no field "height"; known fields: type, radius, halfHeight
RangeError: half-space normal must be nonzero
```

A polygon must be convex and counter-clockwise; a clockwise triangle rejects.

**In[8]:=**
```ts
const attempt = (shape) => {
  try {
    validateShape(shape);
    console.log('valid polygon');
  } catch (e) {
    console.log(`${e.name}: ${e.message}`);
  }
};
attempt({ type: 'polygon', vertices: [[0, 0], [1, 0], [0, 1]] });
attempt({ type: 'polygon', vertices: [[0, 0], [0, 1], [1, 0]] });
```
**Out[8]=**
```text
valid polygon
RangeError: polygon.vertices must be a convex polygon in counter-clockwise order
```

An indexed convexPolyhedron must supply 2 * vertices.length - 4 triangles.

**In[9]:=**
```ts
const cube = {
  type: 'convexPolyhedron',
  vertices: [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
};
try {
  validateShape({ ...cube, indices: [[0, 1, 2], [0, 1, 3], [0, 2, 3], [0, 1, 4], [4, 5, 7]] });
} catch (e) {
  console.log(`${e.name}: ${e.message}`);
}
```
**Out[9]=**
```text
RangeError: indices must triangulate all hull vertices
```

## See Also

See [`roundedPolygon`](roundedPolygon.md), [`roundedTriangle`](roundedTriangle.md) and [`roundedConvexHull`](roundedConvexHull.md) for the shape constructors that run this check before they center their vertices.

[`roundedPolygon`](roundedPolygon.md) · [`roundedTriangle`](roundedTriangle.md) · [`roundedConvexHull`](roundedConvexHull.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shapes.ts#L30)

<!-- END GENERATED -->
