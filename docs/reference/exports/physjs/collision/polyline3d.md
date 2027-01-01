[PhysJS Reference](../../index.md) / [Collision](index.md) / polyline3d

# polyline3d

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:164`](https://github.com/danielsimonjr/PhysJS/blob/1f192722cc935fb4669351a697abcc017e898335/functions/src/collision/terrain.ts#L164)

**Usage**

```ts
polyline3d(vertices, options?)
```

Build zero-thickness 3-D segment collider descriptors from points in body coordinates.

## Import

```ts
import { polyline3d } from '@danielsimonjr/physjs';
```

## Details

- Supply at least two vertices. Each vertex has three finite coordinates.
- By default, the function connects consecutive vertices in input order.
- Set `closed: true` with at least three vertices to connect the final vertex to the first. Supply the first vertex once.
- Alternatively, supply `indices` as a nonempty flat array of zero-based index pairs. The pairs give the endpoint order. Do not combine `indices` with `closed: true`.
- The endpoints of each segment must be distinct. Each descriptor uses the endpoint midpoint as its offset. Its shape vertices are relative to that midpoint.
- The function copies shared surface options to each descriptor. It sets `density` to 1 and `contributesMass` to `false`.
- Use `addColliders` to attach the descriptors to a body in a 3-D world.

### TypeScript signatures

```ts
function polyline3d(vertices: readonly NumericInput[], options?: SurfaceOptions & { readonly closed?: boolean; readonly indices?: NumericInput; }): ColliderDescriptor[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addColliders, createWorld, polyline3d } from '@danielsimonjr/physjs';
```

### Basic Examples

Three points give two segments in input order.

**In[1]:=**
```ts
const parts = polyline3d([[0, 0, 0], [2, 0, 0], [2, 0, 4]]);
const types = parts.map(({ shape }) => shape.type);
const offsets = parts.map(({ offset }) => offset);
assert.deepEqual(types, ['segment', 'segment']);
assert.deepEqual(offsets, [[1, 0, 0], [2, 0, 2]]);
console.log(types, offsets);
```
**Out[1]=**
```text
["segment","segment"] [[1,0,0],[2,0,2]]
```

### Scope

An index pair selects two endpoints. The segment is centred at their midpoint.

**In[2]:=**
```ts
const vertices = [[0, 0, 0], [2, 0, 0], [0, 4, 0]];
const parts = polyline3d(vertices, { indices: [2, 0], friction: 0.4 });
assert.equal(parts.length, 1);
const [{ shape, offset, friction }] = parts;
assert.equal(shape.type, 'segment');
assert.deepEqual(offset, [0, 2, 0]);
assert.deepEqual(shape.vertices, [[0, 2, 0], [0, -2, 0]]);
assert.equal(friction, 0.4);
console.log(shape.vertices, offset, friction);
```
**Out[2]=**
```text
[[0,2,0],[0,-2,0]] [0,2,0] 0.4
```

### Properties and Relations

Closing the path adds one segment. All three segments attach without contributing mass.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const parts = polyline3d([[0, 0, 0], [2, 0, 0], [0, 4, 0]], { closed: true });
const colliders = addColliders(world, body, parts);
const closing = parts.at(-1);
assert.equal(colliders.length, 3);
assert.deepEqual(closing.offset, [0, 2, 0]);
assert.deepEqual(closing.shape.vertices, [[0, 2, 0], [0, -2, 0]]);
assert.ok(parts.every(({ contributesMass }) => contributesMass === false));
console.log(colliders.length, closing.offset, closing.shape.vertices);
```
**Out[3]=**
```text
3 [0,2,0] [[0,2,0],[0,-2,0]]
```

### Possible Issues

Explicit index pairs and automatic closure cannot be combined.

**In[4]:=**
```ts
const vertices = [[0, 0, 0], [2, 0, 0], [0, 4, 0]];
assert.throws(() => polyline3d(vertices, { closed: true, indices: [0, 1] }), RangeError);
console.log('closed with indices rejected');
```
**Out[4]=**
```text
closed with indices rejected
```

## See Also

[`SegmentShape`](../core-types/SegmentShape.md) · [`ShapeDescriptor`](../core-types/ShapeDescriptor.md) · [`ColliderDescriptor`](../core-types/ColliderDescriptor.md) · [`SurfaceOptions`](SurfaceOptions.md) · [`addColliders`](../world/addColliders.md) · [`chain2d`](chain2d.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L164`](https://github.com/danielsimonjr/PhysJS/blob/1f192722cc935fb4669351a697abcc017e898335/functions/src/collision/terrain.ts#L164)

<!-- END GENERATED -->
