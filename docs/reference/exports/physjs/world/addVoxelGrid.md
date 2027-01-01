[PhysJS Reference](../../index.md) / [World](index.md) / addVoxelGrid

# addVoxelGrid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:488`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/voxels.ts#L488)

**Usage**

```ts
addVoxelGrid(world, body, data, voxelSize, options)
```

Attach a sparse, editable grid of occupied cells to an existing body.

## Import

```ts
import { addVoxelGrid } from '@danielsimonjr/physjs';
```

## Details

- Use index rows or packed coordinates. Duplicate cells are counted only once.
- Grid colliders use axis-aligned rectangles in a 2-D world and boxes in a 3-D world.
- The returned grid handle identifies the occupancy and its collider parts. Edit occupancy with `setVoxel` or `setVoxels`.

### TypeScript signatures

```ts
function addVoxelGrid(world: World, body: BodyHandle, data: VoxelData, voxelSize: NumericInput, options?: VoxelOptions): VoxelGridHandle
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addVoxelGrid, createWorld, addBody, getVoxelGrid, getVoxelColliders, getParentVoxelGrid, getBodyVoxelGrids } from '@danielsimonjr/physjs';
```

### Basic Examples

Attach a planar grid with two occupied cells.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const grid = addVoxelGrid(world, body, [[0, 0], [1, 0]], [1, 1]);
const data = getVoxelGrid(world, grid);
assert.ok(data);
assert.deepEqual(data.cells, [[0, 0], [1, 0]]);
console.log(JSON.stringify(data.cells));
```
**Out[1]=**
```text
[[0,0],[1,0]]
```

### Scope

Supply packed integer indices for a spatial voxel.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
const body = addBody(world, { type: 'static' });
const grid = addVoxelGrid(world, body, new Int32Array([0, 1, 2]), [0.5, 0.5, 0.5]);
const data = getVoxelGrid(world, grid);
assert.ok(data);
assert.deepEqual(data.cells, [[0, 1, 2]]);
console.log(JSON.stringify(data.cells));
```
**Out[2]=**
```text
[[0,1,2]]
```

### Properties and Relations

Duplicate coordinates produce one occupied cell and one child collider.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const grid = addVoxelGrid(world, body, [[1, 0], [1, 0]], [1, 1]);
const data = getVoxelGrid(world, grid);
const parts = getVoxelColliders(world, grid);
assert.ok(data);
assert.equal(data.cells.length, 1);
assert.equal(parts.length, 1);
assert.equal(getParentVoxelGrid(world, parts[0]), grid);
console.log(data.cells.length, parts.length);
```
**Out[3]=**
```text
1 1
```

### Possible Issues

Fractional index coordinates are rejected.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
assert.throws(() => addVoxelGrid(world, body, [[0.5, 0]], [1, 1]), RangeError);
const grids = getBodyVoxelGrids(world, body);
assert.equal(grids.length, 0);
console.log(grids.length);
```
**Out[4]=**
```text
0
```

## See Also

[`getVoxelGrid`](getVoxelGrid.md) · [`getVoxelColliders`](getVoxelColliders.md) · [`setVoxel`](setVoxel.md) · [`voxels`](voxels.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L488`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/voxels.ts#L488)

<!-- END GENERATED -->
