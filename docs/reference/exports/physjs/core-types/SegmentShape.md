[PhysJS Reference](../../index.md) / [Core Types](index.md) / SegmentShape

# SegmentShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/shape.ts:75`](https://github.com/danielsimonjr/PhysJS/blob/1f192722cc935fb4669351a697abcc017e898335/core/src/types/shape.ts#L75)

**Usage**

```ts
interface SegmentShape
```

A zero-thickness 3-D segment with two endpoints in shape coordinates.

## Import

```ts
import type { SegmentShape } from '@danielsimonjr/physjs';
```

## Details

- Use this descriptor in a 3-D world. Use `Segment2dShape` for a 2-D world.
- Supply two distinct endpoints. Each endpoint has three finite coordinates.
- A segment is a surface collider. It cannot contribute mass. Use `polyline3d` to build a list of these colliders.

### TypeScript signatures

```ts
interface SegmentShape
```

## Public Members

<a id="member-type"></a>
- `readonly type: "segment"` — The shape tag is `segment`.
<a id="member-vertices"></a>
- `readonly vertices: readonly [NumericInput, NumericInput]` — Two local endpoints, in input order. Each endpoint has x, y and z coordinates.

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, polyline3d } from '@danielsimonjr/physjs';
```

### Basic Examples

Attach a segment that extends 2 m along the z axis.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const vertices = [[0, 0, 0], [0, 0, 2]];
const collider = addCollider(world, body, { shape: { type: 'segment', vertices }, density: 1 });
const shape = getCollider(world, collider).shape;
assert.equal(shape.type, 'segment');
assert.deepEqual(shape.vertices, vertices);
console.log(shape.type, shape.vertices);
```
**Out[1]=**
```text
segment [[0,0,0],[0,0,2]]
```

### Scope

A 2-D world rejects a 3-D segment.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const shape = { type: 'segment', vertices: [[0, 0, 0], [0, 0, 2]] };
assert.throws(() => addCollider(world, body, { shape, density: 1 }));
console.log('segment requires a 3-D world');
```
**Out[2]=**
```text
segment requires a 3-D world
```

### Properties and Relations

A segment from `polyline3d` is a surface collider.

**In[3]:=**
```ts
const [{ shape, contributesMass }] = polyline3d([[0, 0, 0], [0, 0, 2]]);
assert.equal(shape.type, 'segment');
assert.equal(contributesMass, false);
console.log(shape.type, contributesMass);
```
**Out[3]=**
```text
segment false
```

### Possible Issues

A segment with coincident endpoints is rejected.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
assert.throws(() => addCollider(world, body, {
  shape: { type: 'segment', vertices: [[0, 0, 0], [0, 0, 0]] },
  density: 1,
}), /distinct/);
console.log('coincident endpoints rejected');
```
**Out[4]=**
```text
coincident endpoints rejected
```

## See Also

[`ShapeDescriptor`](ShapeDescriptor.md) · [`Segment2dShape`](Segment2dShape.md) · [`polyline3d`](../collision/polyline3d.md) · [`ColliderDescriptor`](ColliderDescriptor.md) · [`addCollider`](../world/addCollider.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/shape.ts#L75`](https://github.com/danielsimonjr/PhysJS/blob/1f192722cc935fb4669351a697abcc017e898335/core/src/types/shape.ts#L75)

<!-- END GENERATED -->
