[PhysJS Reference](../../index.md) / [World](index.md) / voxels

# voxels

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:198`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/voxels.ts#L198)

**Usage**

```ts
voxels(data, voxelSize, options?)
```

`voxels(data, voxelSize, options?)` packs filled cells into boxes and returns one collider descriptor for each box. It does not use a world.

## Import

```ts
import { voxels } from '@danielsimonjr/physjs';
```

## Details

- `voxelSize` holds the size of one cell in metres, with one value for each axis. Its length sets the dimension, which must be 2 or 3. Each value must be finite and more than 0.
- `data` as an array of rows or as an `Int32Array` holds cell indices. `data` as a `Float32Array` or a `Float64Array` holds points in metres relative to `origin`; the function changes each coordinate to an index with `floor(x / size)`.
- Cell `[i, j]` covers the area from `origin + [i, j] * size` to `origin + [i + 1, j + 1] * size`. `origin` is `[0, 0]` or `[0, 0, 0]` by default, in metres.
- Duplicate cells count once. Cells that are adjacent are joined into larger boxes, first along x, then y, then z. Empty regions make no geometry.
- Each descriptor has a `rectangle` shape (2-D) or a `box` shape (3-D) with `halfExtents`, and an `offset` to the centre of the box. All lengths are in metres.
- `options` can also hold collider settings such as `density`, `friction` and `sensor`. Each descriptor has the same settings. An object in the settings, such as `collisionGroups`, is shared between the descriptors, but it is a copy of your object. The default density is 1.
- The descriptors have no internal-face filter. Use `addVoxelGrid` for an editable grid with this filter.
- An unknown option or a wrong data type throws a `TypeError`. An incomplete coordinate group, a bad index or a box that is too large for a finite value throws a `RangeError`.
- The function does not check values such as the density. `addColliders` checks them later.

### TypeScript signatures

```ts
function voxels(data: VoxelData, voxelSize: NumericInput, options?: VoxelOptions): ColliderDescriptor[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addColliders, addVoxelGrid, createWorld, findContacts, getVoxelColliders, voxels } from '@danielsimonjr/physjs';
```

### Basic Examples

Two adjacent cells of 1 m become 1 rectangle. Its half extents are `[1, 0.5]` and its centre is `[1, 0.5]`.

**In[1]:=**
```ts
const parts = voxels([[0, 0], [1, 0]], [1, 1]);
assert.equal(parts.length, 1);
assert.deepEqual(parts[0].shape, { type: 'rectangle', halfExtents: [1, 0.5] });
assert.deepEqual(parts[0].offset, [1, 0.5]);
assert.equal(parts[0].density, 1);
console.log(parts[0]);
```
**Out[1]=**
```text
{"density":1,"shape":{"type":"rectangle","halfExtents":[1,0.5]},"offset":[1,0.5]}
```

### Scope

In 3-D an L shape of 3 cells needs 2 boxes.

**In[2]:=**
```ts
const parts = voxels([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [1, 1, 1]);
const sizes = parts.map((part) => part.shape.halfExtents);
assert.deepEqual(sizes, [[1, 0.5, 0.5], [0.5, 0.5, 0.5]]);
console.log(sizes);
```
**Out[2]=**
```text
[[1,0.5,0.5],[0.5,0.5,0.5]]
```

`origin` moves the grid, and the other options go into each descriptor. The box centre is at x = 10.5 m.

**In[3]:=**
```ts
const [part] = voxels([[0, 0]], [1, 1], { origin: [10, 0], density: 2, friction: 0.9 });
assert.deepEqual(part.offset, [10.5, 0.5]);
assert.deepEqual([part.density, part.friction], [2, 0.9]);
console.log(part.offset, part.density, part.friction);
```
**Out[3]=**
```text
[10.5,0.5] 2 0.9
```

### Properties and Relations

`addVoxelGrid` uses the same packing. A grid with the same 4 cells has as many colliders as there are descriptors: 2.

**In[4]:=**
```ts
const cells = [[0, 0], [1, 0], [2, 0], [0, 1]];
const parts = voxels(cells, [1, 1]);
const world = createWorld({ dims: 2 });
const grid = addVoxelGrid(world, addBody(world, { type: 'static' }), cells, [1, 1]);
const handles = getVoxelColliders(world, grid);
assert.deepEqual([parts.length, handles.length], [2, 2]);
console.log(parts.length, handles.length);
```
**Out[4]=**
```text
2 2
```

### Possible Issues

A float array holds points and not indices. With cells of 0.5 m the point `[1, 0]` is in cell 2, with its centre at x = 1.25 m. The row `[1, 0]` is cell 1, with its centre at x = 0.75 m.

**In[5]:=**
```ts
const point = voxels(new Float32Array([1, 0]), [0.5, 0.5])[0].offset;
const index = voxels([[1, 0]], [0.5, 0.5])[0].offset;
assert.deepEqual([point, index], [[1.25, 0.25], [0.75, 0.25]]);
console.log(point, index);
```
**Out[5]=**
```text
[1.25,0.25] [0.75,0.25]
```

Plain descriptors keep the seam between two boxes. A ball on a flat top touches the seam corner too, so it has 2 contacts. The editable grid gives 1 contact.

**In[6]:=**
```ts
const cells = [[0, -1], [1, -1], [0, -2]];
const count = (attach) => {
  const world = createWorld({ dims: 2 });
  attach(world, addBody(world, { type: 'static' }));
  const ball = addBody(world, { type: 'dynamic', position: [0.95, 0.23] });
  addCollider(world, ball, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
  return findContacts(world).length;
};
const plain = count((world, body) => addColliders(world, body, voxels(cells, [1, 1])));
const grid = count((world, body) => addVoxelGrid(world, body, cells, [1, 1]));
assert.deepEqual([plain, grid], [2, 1]);
console.log({ plain, grid });
```
**Out[6]=**
```text
{"plain":2,"grid":1}
```

## See Also

See [`addVoxelGrid`](addVoxelGrid.md) for an editable grid, [`addColliders`](addColliders.md) to attach the descriptors, [`principalCompound`](principalCompound.md) for a dynamic body with an unbalanced shape, and [`getVoxelColliders`](getVoxelColliders.md).

[`addVoxelGrid`](addVoxelGrid.md) · [`addColliders`](addColliders.md) · [`principalCompound`](principalCompound.md) · [`getVoxelColliders`](getVoxelColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L198`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/voxels.ts#L198)

<!-- END GENERATED -->
