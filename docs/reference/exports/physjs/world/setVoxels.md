[PhysJS Reference](../../index.md) / [World](index.md) / setVoxels

# setVoxels

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:509`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/voxels.ts#L509)

**Usage**

```ts
setVoxels(world, id, edits)
```

`setVoxels(world, id, edits)` fills or empties several cells of a voxel grid in one operation and updates the colliders of the grid.

## Import

```ts
import { setVoxels } from '@danielsimonjr/physjs';
```

## Details

- `edits` is an array of `{ cell, filled }`. `cell` holds grid indices, and `filled` is `true` or `false`.
- The edits are applied in the order of the array. The last edit of a cell is the one that counts.
- Each index is a whole number in the signed 32-bit range. A fractional index or an index out of range throws a `RangeError`.
- An unknown field, a wrong number of indices or a `filled` value that is not a boolean throws a `TypeError`. An argument that is not an array also throws a `TypeError`.
- The change is atomic. When a check fails, the call throws and the world does not change.
- When the filled cells are the same as before, the function returns at once and changes nothing.
- The grid is packed again. A box keeps its collider handle when its lower corner does not move.
- Grids that are linked to this grid are updated in the same call. An edit that puts a cell into a cell of a linked grid throws a `RangeError`.
- On a dynamic body the mass and the inertia follow the filled cells, unless `contributesMass` is `false`. Without an automatic mass frame, the centre of mass must stay at the body origin. An edit that moves it throws a `RangeError`.
- The call can wake the owner body, and the bodies that touch the changed boxes or are now reached by them. The stored contact impulses of the changed boxes are removed.
- A grid handle is a counter value of one world. It holds no world identity. A handle from another world can name an unrelated live grid of `world`. The call then uses that grid and does not throw. A handle that names no live grid of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setVoxels(world: World, id: VoxelGridHandle, edits: readonly VoxelEdit[]): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addVoxelGrid, checksum, createWorld, getMass, getVoxel, getVoxelGrid, setVoxels } from '@danielsimonjr/physjs';
```

### Basic Examples

Fill one cell and empty another in one call. The grid then has the cells `[1, 0]` and `[2, 0]`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0], [1, 0]], [1, 1]);
setVoxels(world, id, [
  { cell: [2, 0], filled: true },
  { cell: [0, 0], filled: false },
]);
const { cells } = getVoxelGrid(world, id);
assert.deepEqual(cells, [[1, 0], [2, 0]]);
console.log(cells);
```
**Out[1]=**
```text
[[1,0],[2,0]]
```

### Scope

When a list has two edits of one cell, the last one counts. The cell `[5, 5]` stays empty.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
setVoxels(world, id, [
  { cell: [5, 5], filled: true },
  { cell: [5, 5], filled: false },
]);
const filled = getVoxel(world, id, [5, 5]);
assert.equal(filled, false);
console.log(filled);
```
**Out[2]=**
```text
false
```

### Properties and Relations

A bad edit cancels the complete list. The first edit is correct, but the second has a fractional index, so the grid keeps 1 cell.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
const before = checksum(world);
assert.throws(
  () =>
    setVoxels(world, id, [
      { cell: [1, 0], filled: true },
      { cell: [2.5, 0], filled: true },
    ]),
  RangeError
);
const count = getVoxelGrid(world, id).cells.length;
assert.equal(count, 1);
assert.equal(checksum(world), before);
console.log(count);
```
**Out[3]=**
```text
1
```

One call can keep a dynamic body balanced. Two symmetric cells increase the mass from 6 kg to 12 kg.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const id = addVoxelGrid(world, body, [[-1, 0], [0, 0]], [1, 1], { origin: [0, -0.5], density: 3 });
const before = getMass(world, body);
setVoxels(world, id, [
  { cell: [-2, 0], filled: true },
  { cell: [1, 0], filled: true },
]);
const after = getMass(world, body);
assert.deepEqual([before, after], [6, 12]);
console.log(before, after);
```
**Out[4]=**
```text
6 12
```

### Possible Issues

A cell on one side only moves the centre of mass of a dynamic body, and the call throws. Edit both sides together, or make the body with `massFrame: 'automatic'`.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const id = addVoxelGrid(world, body, [[-1, 0], [0, 0]], [1, 1], { origin: [0, -0.5] });
const edit = [{ cell: [1, 0], filled: true }];
assert.throws(() => setVoxels(world, id, edit), /centre of mass/);
const free = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
const second = addVoxelGrid(world, free, [[-1, 0], [0, 0]], [1, 1], { origin: [0, -0.5] });
setVoxels(world, second, edit);
const masses = [getMass(world, body), getMass(world, free)];
assert.deepEqual(masses, [2, 3]);
console.log(masses);
```
**Out[5]=**
```text
[2,3]
```

A grid handle carries no world identity. A handle from world `a` empties the 1 cell of an unrelated grid of world `b`.

**In[6]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addVoxelGrid(a, addBody(a, { type: 'static' }), [[0, 0]], [1, 1]);
const other = addVoxelGrid(b, addBody(b, { type: 'static' }), [[0, 0]], [1, 1]);
setVoxels(b, fromA, [{ cell: [0, 0], filled: false }]);
const counts = [getVoxelGrid(a, fromA).cells.length, getVoxelGrid(b, other).cells.length];
assert.deepEqual(counts, [1, 0]);
console.log(counts);
```
**Out[6]=**
```text
[1,0]
```

## See Also

See [`setVoxel`](setVoxel.md) for one cell, [`getVoxel`](getVoxel.md) to read a cell, [`getVoxelColliders`](getVoxelColliders.md) for the new colliders, [`setVoxelGridSettings`](setVoxelGridSettings.md) for the material, and [`addVoxelGrid`](addVoxelGrid.md).

[`setVoxel`](setVoxel.md) · [`getVoxel`](getVoxel.md) · [`getVoxelColliders`](getVoxelColliders.md) · [`setVoxelGridSettings`](setVoxelGridSettings.md) · [`addVoxelGrid`](addVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L509`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/voxels.ts#L509)

<!-- END GENERATED -->
