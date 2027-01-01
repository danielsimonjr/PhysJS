[PhysJS Reference](../../index.md) / [Core Types](index.md) / ShapeDescriptor

# ShapeDescriptor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`core/src/types/shape.ts:155`](https://github.com/danielsimonjr/PhysJS/blob/1f192722cc935fb4669351a697abcc017e898335/core/src/types/shape.ts#L155)

**Usage**

```ts
type ShapeDescriptor
```

A shape in the `SHAPES` catalog. The `type` field selects the geometry and its fields.

## Import

```ts
import type { ShapeDescriptor } from '@danielsimonjr/physjs';
```

## Details

- Use a shape that matches the dimensions of the world.
- `segment` selects `SegmentShape` for a 3-D segment. Its two endpoints each have three coordinates.
- `segment2d` selects `Segment2dShape` for a 2-D segment. Its two endpoints each have two coordinates.
- The `polyline3d` builder returns collider descriptors whose `shape` fields use the `segment` tag.

### TypeScript signatures

```ts
type ShapeDescriptor =
  | HalfSpaceShape
  | HalfSpace2dShape
  | RoundedBoxShape
  | RoundedRectangleShape
  | RoundedPolygonShape
  | RoundedCylinderShape
  | RoundedConeShape
  | RoundedTriangleShape
  | RoundedConvexPolyhedronShape
  | CylinderShape
  | ConeShape
  | SegmentShape
  | Segment2dShape
  | TriangleShape
  | ConvexPolyhedronShape
  | SphereShape
  | BoxShape
  | CapsuleShape
  | CircleShape
  | RectangleShape
  | Capsule2dShape
  | PolygonShape;
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, polyline3d } from '@danielsimonjr/physjs';
```

### Basic Examples

A 3-D collider can use the `segment` tag.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const shape = { type: 'segment', vertices: [[0, 0, 0], [0, 0, 2]] };
const collider = addCollider(world, body, { shape, density: 1 });
const tag = getCollider(world, collider).shape.type;
assert.equal(tag, 'segment');
console.log(tag);
```
**Out[1]=**
```text
segment
```

### Scope

A planar segment uses the `segment2d` tag.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const shape = { type: 'segment2d', vertices: [[0, 0], [0, 2]] };
const collider = addCollider(world, body, { shape, density: 1 });
const tag = getCollider(world, collider).shape.type;
assert.equal(tag, 'segment2d');
console.log(tag);
```
**Out[2]=**
```text
segment2d
```

### Properties and Relations

Each collider descriptor from `polyline3d` contains a spatial segment shape.

**In[3]:=**
```ts
const parts = polyline3d([[0, 0, 0], [0, 0, 2], [0, 2, 2]]);
const tags = parts.map(({ shape }) => shape.type);
assert.deepEqual(tags, ['segment', 'segment']);
console.log(tags);
```
**Out[3]=**
```text
["segment","segment"]
```

### Possible Issues

The planar segment tag cannot be used in a 3-D world.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
assert.throws(() => addCollider(world, body, {
  shape: { type: 'segment2d', vertices: [[0, 0], [0, 2]] },
  density: 1,
}));
console.log('segment2d requires a 2-D world');
```
**Out[4]=**
```text
segment2d requires a 2-D world
```

## See Also

[`SHAPES`](../core-catalog/SHAPES.md) · [`SegmentShape`](SegmentShape.md) · [`Segment2dShape`](Segment2dShape.md) · [`polyline3d`](../collision/polyline3d.md) · [`ColliderDescriptor`](ColliderDescriptor.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/shape.ts#L155`](https://github.com/danielsimonjr/PhysJS/blob/1f192722cc935fb4669351a697abcc017e898335/core/src/types/shape.ts#L155)

<!-- END GENERATED -->
