[PhysJS Reference](../../index.md) / [World](index.md) / getVoxelGrid

# getVoxelGrid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:214`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/voxels.ts#L214)

**Usage**

```ts
getVoxelGrid(world, id)
```

`getVoxelGrid(world, id)` returns a copy of the record of the voxel grid `id`, or `undefined` when no live grid has this handle.

## Import

```ts
import { getVoxelGrid } from '@danielsimonjr/physjs';
```

## Details

- The record has `body`, `origin` and `voxelSize` (metres), `cells`, `settings`, `neighbors` and `handles`.
- `cells` holds the indices of the filled cells, sorted by x, then y, then z, without duplicates.
- `origin` is the lower corner of cell zero in the frame of the body origin.
- `handles` holds the colliders of the packed boxes. One collider can cover many cells.
- `neighbors` holds the linked grids. `neighborShifts` gives the offset in cells for each grid that `combineVoxelStates` linked on a different body. `surfaceNeighbors` lists the grids that `linkVoxelSurfaces` linked.
- The record is an independent copy. A change to it does not change the world. Use `setVoxels` or `setVoxelGridSettings` to edit the grid.
- The function copies all cells at each call. Use `getVoxel` to test one cell.
- A grid handle is a counter value of one world and holds no world identity. A handle from another world can name an unrelated live grid of `world`, and the call then returns that grid. This function does not throw for an unknown handle.

### TypeScript signatures

```ts
function getVoxelGrid(world: World, id: VoxelGridHandle): VoxelGridRecord | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addVoxelGrid, combineVoxelStates, createWorld, getVoxelGrid, removeVoxelGrid } from '@danielsimonjr/physjs';
```

### Basic Examples

A grid with 2 different cells: the duplicate is removed and the cells are sorted.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const id = addVoxelGrid(world, body, [[1, 0], [0, 0], [1, 0]], [1, 1]);
const { cells } = getVoxelGrid(world, id);
assert.deepEqual(cells, [[0, 0], [1, 0]]);
console.log(cells);
```
**Out[1]=**
```text
[[0,0],[1,0]]
```

### Scope

The record also shows the geometry data and the settings: cells of 0.5 m and a friction of 0.9.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const id = addVoxelGrid(world, body, [[0, 0, 0]], [0.5, 0.5, 0.5], { origin: [0, -1, 0], friction: 0.9 });
const { origin, voxelSize, settings } = getVoxelGrid(world, id);
assert.deepEqual([origin, voxelSize], [[0, -1, 0], [0.5, 0.5, 0.5]]);
assert.deepEqual(settings, { friction: 0.9, density: 1 });
console.log(origin, voxelSize, settings);
```
**Out[2]=**
```text
[0,-1,0] [0.5,0.5,0.5] {"friction":0.9,"density":1}
```

### Properties and Relations

The record is a copy. A new cell in the copy does not change the grid, which still has 1 cell.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
const copy = getVoxelGrid(world, id);
copy.cells.push([5, 5]);
const count = getVoxelGrid(world, id).cells.length;
assert.equal(count, 1);
console.log(count);
```
**Out[3]=**
```text
1
```

A link between grids on two bodies adds `neighbors` and `neighborShifts`. The origin of `b` is 1 cell to the right of the origin of `a`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, 0]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, 0]], [1, 1]);
combineVoxelStates(world, a, b);
const record = getVoxelGrid(world, a);
const shift = record.neighborShifts.get(b);
assert.deepEqual(record.neighbors, [b]);
assert.deepEqual(shift, [1, 0]);
console.log(shift);
```
**Out[4]=**
```text
[1,0]
```

### Possible Issues

After `removeVoxelGrid` the result is `undefined`. The function does not throw.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
removeVoxelGrid(world, id);
const record = getVoxelGrid(world, id);
assert.equal(record, undefined);
console.log(record);
```
**Out[5]=**
```text
undefined
```

A grid handle carries no world identity. A handle from world `a` reads the cell `[9, 9]` of an unrelated grid of world `b`.

**In[6]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addVoxelGrid(a, addBody(a, { type: 'static' }), [[0, 0]], [1, 1]);
addVoxelGrid(b, addBody(b, { type: 'static' }), [[9, 9]], [1, 1]);
const { cells } = getVoxelGrid(b, fromA);
assert.deepEqual(cells, [[9, 9]]);
console.log(cells);
```
**Out[6]=**
```text
[[9,9]]
```

## See Also

See [`addVoxelGrid`](addVoxelGrid.md) to make a grid, [`getVoxel`](getVoxel.md) to test one cell, [`getVoxelColliders`](getVoxelColliders.md) for the colliders only, [`setVoxels`](setVoxels.md) to edit the cells, and [`combineVoxelStates`](combineVoxelStates.md) for links.

[`addVoxelGrid`](addVoxelGrid.md) · [`getVoxel`](getVoxel.md) · [`getVoxelColliders`](getVoxelColliders.md) · [`setVoxels`](setVoxels.md) · [`combineVoxelStates`](combineVoxelStates.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L214`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/voxels.ts#L214)

<!-- END GENERATED -->
