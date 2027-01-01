[PhysJS Reference](../../index.md) / [Collision](index.md) / validateShape

# validateShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shapes.ts#L35)

**Usage**

```ts
validateShape(shape)
```

`validateShape(shape)` checks one collision shape descriptor against its `SHAPES` catalog row: a known type, no parameter outside that row, every number within its rule, and the shape kernel's own geometric check. It returns `undefined` for a valid shape, throws for an invalid one, and never mutates the input.

## Import

```ts
import { validateShape } from '@danielsimonjr/physjs';
```

## Details

- The check runs against the `SHAPES` row for `shape.type`. It rejects a value that is not an object, an unknown type, any key not in the row (`type` plus the row's parameter names), an omitted required parameter, and a parameter outside its rule. `indices` is the only optional parameter.
- Lengths are metres: `radius`, `halfHeight`, `halfExtents`, `vertices` and `borderRadius`. Normals for `halfSpace` and `halfSpace2d` are nonzero direction vectors; the kernel normalizes them, so the scale carries no unit.
- Rules by row: `radius`, `halfHeight`, `halfExtents` and `borderRadius` must be finite numbers > 0; `vertices`, `normal` and `indices` must be finite numbers. The rules come from `VALUE_RULES`, and the error for a number outside its rule states the rule.
- A parameter that is one vector (`halfExtents`, `normal`) can be a plain array or a typed array such as `Float64Array`. A point list (`vertices`, `indices`) must be a plain array, but each of its rows can be a typed array. A `DataView` is rejected.
- After the numeric checks, some kernels run their own geometric check. A `polygon` or `roundedPolygon` vertex loop must be convex and counter-clockwise (total turning 2*pi). A `triangle` needs exactly three non-collinear vertices; a `segment2d` needs exactly two distinct vertices. A half-space normal must be nonzero. A `roundedTriangle` needs exactly three non-collinear vertices, and a `roundedConvexPolyhedron` needs a noncoplanar hull. A `roundedCone` needs finite positive mass properties.
- The optional `indices` of a `convexPolyhedron` or `roundedConvexPolyhedron` must form a closed triangulated hull that uses every vertex (`indices.length === 2 * vertices.length - 4`). Each index must be a safe integer in range, no vertex can repeat, no face can be degenerate, and each face must be wound outward. Coplanar neighbouring triangles are accepted; a hull with all its vertices in one plane is rejected.
- A wrong type, a wrong length or an unknown field throws `TypeError`. An unknown type, a number outside its rule or a failed geometric check throws `RangeError`. The parameter errors name the parameter, for example `box.halfExtents[1]`. The geometric errors describe the fault, and most do not give the full parameter path. One case differs: a `convexPolyhedron` without `indices` whose points are coplanar throws a plain `Error` from the hull builder.
- The check reads only the descriptor, not a world. `addCollider` runs the same check, and then makes more checks. It rejects a shape whose row dimension differs from the world. By default it also rejects a solid shape whose centroid is not at the local origin. A shape that passes `validateShape` can thus still fail in `addCollider`.
- Related: `roundedPolygon`, `roundedTriangle` and `roundedConvexHull` validate their own shape through this function before they centre the vertices, and `SHAPES` is the catalog the check reads.

### TypeScript signatures

```ts
function validateShape(shape: ShapeDescriptor): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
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
const valid = shapes.every((shape) => validateShape(shape) === undefined);
assert.equal(valid, true);
console.log(valid);
```
**Out[1]=**
```text
true
```

A missing parameter and a wrong-length array throw an error that names the parameter. An unknown type throws an error that lists the known types.

**In[2]:=**
```ts
const messages = [];
const attempt = (shape) => {
  try {
    validateShape(shape);
  } catch (e) {
    messages.push(`${e.name}: ${e.message}`);
    console.log(`${e.name}: ${e.message}`);
  }
};
attempt({ type: 'sphere' });
attempt({ type: 'box', halfExtents: [1, 2] });
attempt({ type: 'torus' });
assert.equal(messages.length, 3);
assert.equal(messages[0], 'TypeError: sphere.radius must be a number; got undefined');
assert.equal(messages[1], 'TypeError: box.halfExtents must be an array of 3 numbers; got [1,2]');
assert.ok(messages[2].startsWith('RangeError: shape type must be one of '));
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
assert.equal(validateShape(shape), undefined);
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
let message = '';
try {
  addCollider(world, body, { shape, density: 1 });
} catch (e) {
  message = e.message;
}
assert.equal(message, 'rectangle is a 2-D shape; this world is 3-D');
console.log(message);
```
**Out[3]=**
```text
rectangle is a 2-D shape; this world is 3-D
```

Typed arrays are accepted, and the optional parameter `indices` may be omitted.

**In[4]:=**
```ts
const typed = validateShape({ type: 'box', halfExtents: new Float64Array([1, 1, 1]) });
const hull = validateShape({
  type: 'convexPolyhedron',
  vertices: [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
});
assert.equal(typed, undefined);
assert.equal(hull, undefined);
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
let message = '';
try {
  addCollider(world, body, { shape: { type: 'sphere', radius: 0 }, density: 1 });
} catch (e) {
  message = `${e.name}: ${e.message}`;
}
assert.equal(message, 'RangeError: sphere.radius must be a finite number > 0; got 0');
assert.equal(world.colliders.byHandle.size, 0);
console.log(message);
addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
assert.equal(world.colliders.byHandle.size, 1);
console.log('collider added');
```
**Out[5]=**
```text
RangeError: sphere.radius must be a finite number > 0; got 0
collider added
```

The list of accepted types in the error comes from the SHAPES catalog itself.

**In[6]:=**
```ts
const types = SHAPES.map((row) => row.type).join(', ');
let message = '';
try {
  validateShape({ type: 'torus' });
} catch (e) {
  message = e.message;
}
const same = message === `shape type must be one of ${types}; got torus`;
assert.equal(same, true);
console.log(same);
```
**Out[6]=**
```text
true
```

### Possible Issues

Non-object input, an unknown field and a zero half-space normal all throw.

**In[7]:=**
```ts
const messages = [];
const attempt = (shape) => {
  try {
    validateShape(shape);
  } catch (e) {
    messages.push(`${e.name}: ${e.message}`);
    console.log(`${e.name}: ${e.message}`);
  }
};
attempt(null);
attempt({ type: 'capsule', radius: 1, halfHeight: 1, height: 3 });
attempt({ type: 'halfSpace', normal: [0, 0, 0] });
assert.deepEqual(messages, [
  'TypeError: shape must be an object; got null',
  'TypeError: capsule shape has no field "height"; known fields: type, radius, halfHeight',
  'RangeError: half-space normal must be nonzero',
]);
```
**Out[7]=**
```text
TypeError: shape must be an object; got null
TypeError: capsule shape has no field "height"; known fields: type, radius, halfHeight
RangeError: half-space normal must be nonzero
```

A polygon must be convex and counter-clockwise; a clockwise triangle is rejected.

**In[8]:=**
```ts
const results = [];
const attempt = (shape) => {
  try {
    validateShape(shape);
    results.push('valid polygon');
  } catch (e) {
    results.push(`${e.name}: ${e.message}`);
  }
};
attempt({ type: 'polygon', vertices: [[0, 0], [1, 0], [0, 1]] });
attempt({ type: 'polygon', vertices: [[0, 0], [0, 1], [1, 0]] });
assert.deepEqual(results, [
  'valid polygon',
  'RangeError: polygon.vertices must be a convex polygon in counter-clockwise order',
]);
console.log(results.join('\n'));
```
**Out[8]=**
```text
valid polygon
RangeError: polygon.vertices must be a convex polygon in counter-clockwise order
```

validateShape does not check that the centroid is at the local origin. This polygon is valid, but addCollider rejects it.

**In[9]:=**
```ts
const shape = { type: 'polygon', vertices: [[0, 0], [1, 0], [0, 1]] };
assert.equal(validateShape(shape), undefined);
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
let message = '';
try {
  addCollider(world, body, { shape, density: 1 });
} catch (e) {
  message = `${e.name}: ${e.message}`;
}
const offCentre = message.startsWith('RangeError: polygon must be centred on its centroid');
assert.equal(offCentre, true);
console.log(offCentre);
```
**Out[9]=**
```text
true
```

An indexed convexPolyhedron must supply 2 * vertices.length - 4 triangles. This cube has 8 vertices and needs 12 triangles, but the list has 5.

**In[10]:=**
```ts
const cube = {
  type: 'convexPolyhedron',
  vertices: [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
};
const indices = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [0, 1, 4], [4, 5, 7]];
assert.equal(2 * cube.vertices.length - 4, 12);
assert.equal(indices.length, 5);
let message = '';
try {
  validateShape({ ...cube, indices });
} catch (e) {
  message = `${e.name}: ${e.message}`;
}
assert.equal(message, 'RangeError: indices must triangulate all hull vertices');
console.log(message);
```
**Out[10]=**
```text
RangeError: indices must triangulate all hull vertices
```

A coplanar convexPolyhedron without indices throws a plain Error, not a RangeError. Do not filter on the error class to detect an invalid shape.

**In[11]:=**
```ts
let caught;
try {
  validateShape({ type: 'convexPolyhedron', vertices: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] });
} catch (e) {
  caught = e;
}
assert.equal(caught.name, 'Error');
assert.equal(caught instanceof RangeError, false);
console.log(caught.name);
```
**Out[11]=**
```text
Error
```

## See Also

See [`roundedPolygon`](roundedPolygon.md), [`roundedTriangle`](roundedTriangle.md) and [`roundedConvexHull`](roundedConvexHull.md) for the shape constructors that run this check before they centre their vertices.

[`roundedPolygon`](roundedPolygon.md) · [`roundedTriangle`](roundedTriangle.md) · [`roundedConvexHull`](roundedConvexHull.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shapes.ts#L35)

<!-- END GENERATED -->
