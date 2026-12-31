[PhysJS Reference](../../index.md) / [World](index.md) / getVoxel

# getVoxel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:240`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L240)

**Usage**

```ts
getVoxel(world, id, cell)
```

`getVoxel(world, id, cell)` reports whether the integer cell `cell` is occupied in the live voxel grid `id` of `world`, returning `true` for an occupied cell and `false` otherwise.

## Import

```ts
import { getVoxel } from '@danielsimonjr/physjs';
```

## Details

- The test is a binary search over the grid's canonically sorted occupancy list, so each query costs O(log n) in the number of occupied cells and allocates nothing. The cell coordinates are grid indices, not metres: along axis k one index step spans `voxelSize[k]` m from the grid origin, so cell `c` covers the body-local interval from `origin[k] + c * voxelSize[k]` to `origin[k] + (c + 1) * voxelSize[k]`.
- `cell` must have exactly one component per world axis (`world.dims`). A wrong type or length throws `TypeError: voxel index must be an array of <dims> numbers; got <value>`; a non-finite component throws `RangeError: voxel index[k] must be a finite number; got <x>`; a non-integer component or a component outside the signed 32-bit range throws `RangeError: voxel indices must be signed 32-bit integers`. The value `-0` normalises to `0`.
- Storage is sparse: any integer index within the signed 32-bit range (`-2147483648` to `2147483647`) is a valid coordinate whether or not the grid has a cell there. An unoccupied coordinate anywhere in that range answers `false` without allocating a gap, and a far occupied cell answers `true` as cheaply as a near one.
- `id` must be a live handle in this `world`. A handle whose grid was removed with `removeVoxelGrid`, or any handle this world never minted, throws `RangeError: voxel grid handle is not live in this world`. A stale handle stays dead even when a later grid reuses the numeric id.
- The call is read-only and always reflects the current occupancy of this world: `setVoxel` and `setVoxels` edits are visible immediately, and after `snapshot` / `restore` the same handle queries the restored state. To read the whole occupancy list at once, `getVoxelGrid` returns an independent clone of the grid record (`cells`, settings, packed handles and coupling links).
- Companions: `addVoxelGrid` attaches a grid, `setVoxel` and `setVoxels` edit occupancy, `getVoxelGrid` clones the record, `getVoxelColliders` and `getParentVoxelGrid` work on the packed colliders (adjacent cells merge, so the collider count can be lower than the cell count), and `getBodyVoxelGrids` lists a body's grids.

### TypeScript signatures

```ts
function getVoxel(world: World, id: VoxelGridHandle, cell: NumericInput): boolean
```

## Examples

Additional imports for these examples

```ts
import { addBody, addVoxelGrid, createWorld, getVoxel, getVoxelGrid, removeVoxelGrid, restore, setVoxel, snapshot } from '@danielsimonjr/physjs';
```

### Basic Examples

Membership by cell on a 3-D grid: duplicate input cells count once, and only exactly occupied coordinates read `true`.

**In[1]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0, 0], [1, 0, 0], [1, 0, 0]], [1, 1, 1]);
console.log(JSON.stringify([getVoxel(w, g, [0, 0, 0]), getVoxel(w, g, [1, 0, 0]), getVoxel(w, g, [1, 1, 0]), getVoxel(w, g, [2, 0, 0])]));
```
**Out[1]=**
```text
[true,true,false,false]
```

Sparse coordinates: int32-extreme indices are valid queries whether or not a cell exists there, and a far filled cell answers as cheaply as a near one.

**In[2]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
console.log(JSON.stringify([getVoxel(w, g, [-2147483648, 2147483647]), getVoxel(w, g, [0, 0])]));
setVoxel(w, g, [1000000000, -1000000000], true);
console.log(JSON.stringify([getVoxel(w, g, [1000000000, -1000000000]), getVoxel(w, g, [999999999, 0])]));
```
**Out[2]=**
```text
[false,true]
[true,false]
```

### Scope

The query shape follows the world dimensions, and the same membership test works on a grid authored from flat `Int32Array` index rows and on one authored from packed `Float64Array` metre samples.

**In[3]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const rows = addVoxelGrid(w, body, new Int32Array([0, 0, 0, 1, 0, 0]), [1, 1, 1]);
const samples = addVoxelGrid(w, body, new Float64Array([1.9, 0.1, 0.5]), [1, 1, 1]);
console.log(JSON.stringify([getVoxel(w, rows, [1, 0, 0]), getVoxel(w, rows, [0, 1, 0]), getVoxel(w, samples, [1, 0, 0]), getVoxel(w, samples, [2, 0, 0])]));
```
**Out[3]=**
```text
[true,false,true,false]
```

### Properties and Relations

The binary search agrees exactly with the canonical `cells` list that `getVoxelGrid` reports, for occupied, empty and extreme coordinates alike.

**In[4]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[1, 0, 0], [-2, 0, 0], [0, 5, 0]], [2, 0.5, 1]);
const cells = getVoxelGrid(w, g).cells;
const probes = [[-2, 0, 0], [0, 5, 0], [1, 0, 0], [0, 0, 0], [-3, 0, 0], [2147483647, 0, 0]];
console.log(JSON.stringify(probes.map((p) => getVoxel(w, g, p) === cells.some((c) => c[0] === p[0] && c[1] === p[1] && c[2] === p[2]))));
```
**Out[4]=**
```text
[true,true,true,true,true,true]
```

Occupancy edits are visible immediately, and a snapshot/restore round trip returns the queried state: the same handle reads the restored grid.

**In[5]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const saved = snapshot(w);
setVoxel(w, g, [0, 0], false);
setVoxel(w, g, [3, 1], true);
const edited = [getVoxel(w, g, [0, 0]), getVoxel(w, g, [3, 1])];
restore(w, saved);
console.log(JSON.stringify([edited, getVoxel(w, g, [0, 0]), getVoxel(w, g, [3, 1])]));
```
**Out[5]=**
```text
[[false,true],true,false]
```

### Possible Issues

A removed grid's handle is dead for good: querying it throws even though a later grid reuses the numeric id in the same world.

**In[6]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
removeVoxelGrid(w, g);
try {
  getVoxel(w, g, [0, 0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
const fresh = addVoxelGrid(w, body, [[1, 0]], [1, 1]);
console.log(JSON.stringify([fresh !== g, getVoxel(w, fresh, [0, 0]), getVoxel(w, fresh, [1, 0])]));
```
**Out[6]=**
```text
RangeError: voxel grid handle is not live in this world
[true,false,true]
```

The cell is an integer index, not a metre point: metre coordinates, wrong lengths, non-finite values and out-of-range integers all throw before any lookup.

**In[7]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, new Float64Array([0.9, 0.1]), [0.5, 1]);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
console.log(JSON.stringify([getVoxel(w, g, [1, 0]), getVoxel(w, g, [0, 0])]));
attempt(() => getVoxel(w, g, [0.9, 0]));
attempt(() => getVoxel(w, g, [0]));
attempt(() => getVoxel(w, g, [0, 0, 0]));
attempt(() => getVoxel(w, g, [0, NaN]));
attempt(() => getVoxel(w, g, [3, 2147483648]));
```
**Out[7]=**
```text
[true,false]
RangeError: voxel indices must be signed 32-bit integers
TypeError: voxel index must be an array of 2 numbers; got [0]
TypeError: voxel index must be an array of 2 numbers; got [0,0,0]
RangeError: voxel index[1] must be a finite number; got NaN
RangeError: voxel indices must be signed 32-bit integers
```

## See Also

See [`setVoxel`](setVoxel.md) and [`setVoxels`](setVoxels.md) for occupancy edits, [`getVoxelGrid`](getVoxelGrid.md) for an independent copy of the whole grid record, [`getVoxelColliders`](getVoxelColliders.md) and [`getParentVoxelGrid`](getParentVoxelGrid.md) for the packed colliders, and [`addVoxelGrid`](addVoxelGrid.md) to attach a grid.

[`setVoxel`](setVoxel.md) · [`setVoxels`](setVoxels.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`getVoxelColliders`](getVoxelColliders.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`addVoxelGrid`](addVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L240`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L240)

<!-- END GENERATED -->
