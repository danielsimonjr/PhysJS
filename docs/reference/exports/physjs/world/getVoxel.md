[PhysJS Reference](../../index.md) / [World](index.md) / getVoxel

# getVoxel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:240`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L240)

**Usage**

```ts
getVoxel(world, id, cell)
```

`getVoxel(world, id, cell)` returns `true` when the cell `cell` of the voxel grid is filled, and `false` when it is empty.

## Import

```ts
import { getVoxel } from '@danielsimonjr/physjs';
```

## Details

- `cell` holds grid indices: `[i, j]` in 2-D and `[i, j, k]` in 3-D. Negative indices are correct. The indices are not a position in metres.
- A cell has one index for each dimension. Each index is a whole number in the signed 32-bit range. A fractional index or an index out of range throws a `RangeError`, and a wrong number of indices throws a `TypeError`.
- Any cell in range that was not filled gives `false`. A grid has no borders.
- The function does a binary search in the sorted list of cells. The time increases with the logarithm of the number of cells.
- The cells turn and move with the body. For a world point, first find the point in the frame of the body origin. Then subtract the grid origin, divide by the cell size and round down.
- `localPoint` uses the frame of the centre of mass. This is the frame of the body origin only when the body has no automatic mass frame.
- A grid handle is a counter value of one world. It holds no world identity. A handle from another world can name an unrelated live grid of `world`. The call then uses that grid and does not throw. A handle that names no live grid of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getVoxel(world: World, id: VoxelGridHandle, cell: NumericInput): boolean
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addVoxelGrid, createWorld, getVoxel, localPoint, setVoxel } from '@danielsimonjr/physjs';
```

### Basic Examples

A filled cell gives `true`, and an empty cell gives `false`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0], [-1, 0]], [1, 1]);
const result = [[-1, 0], [0, 0], [1, 0]].map((cell) => getVoxel(world, id, cell));
assert.deepEqual(result, [true, true, false]);
console.log(result);
```
**Out[1]=**
```text
[true,true,false]
```

### Scope

Find the cell below a world point. The body is at x = 10 m and the cells are 0.5 m, so the point x = 11.2 m is in cell 2.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static', position: [10, 0] });
const id = addVoxelGrid(world, body, [[2, 0]], [0.5, 0.5]);
const local = localPoint(world, body, [11.2, 0.1]);
const cell = local.map((x) => Math.floor(x / 0.5));
const filled = getVoxel(world, id, cell);
assert.deepEqual(cell, [2, 0]);
assert.equal(filled, true);
console.log(cell, filled);
```
**Out[2]=**
```text
[2,0] true
```

### Properties and Relations

`setVoxel` changes the value that this function reads.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
const before = getVoxel(world, id, [3, 4]);
setVoxel(world, id, [3, 4], true);
const after = getVoxel(world, id, [3, 4]);
assert.deepEqual([before, after], [false, true]);
console.log(before, after);
```
**Out[3]=**
```text
false true
```

### Possible Issues

A fractional index throws a `RangeError`. The function does not round it.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
let message = '';
try {
  getVoxel(world, id, [0.5, 0]);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: voxel indices must be signed 32-bit integers');
console.log(message);
```
**Out[4]=**
```text
RangeError: voxel indices must be signed 32-bit integers
```

A grid handle carries no world identity. A handle from world `a` reads the cell `[9, 9]` of an unrelated grid of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addVoxelGrid(a, addBody(a, { type: 'static' }), [[0, 0]], [1, 1]);
addVoxelGrid(b, addBody(b, { type: 'static' }), [[9, 9]], [1, 1]);
const result = [getVoxel(a, fromA, [9, 9]), getVoxel(b, fromA, [9, 9])];
assert.deepEqual(result, [false, true]);
console.log(result);
```
**Out[5]=**
```text
[false,true]
```

## See Also

See [`setVoxel`](setVoxel.md) to change one cell, [`setVoxels`](setVoxels.md) for many cells, [`getVoxelGrid`](getVoxelGrid.md) for the complete list of cells, and [`localPoint`](../dynamics/localPoint.md).

[`setVoxel`](setVoxel.md) · [`setVoxels`](setVoxels.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`localPoint`](../dynamics/localPoint.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L240`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L240)

<!-- END GENERATED -->
