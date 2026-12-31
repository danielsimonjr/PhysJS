[PhysJS Reference](../../index.md) / [World](index.md) / setVoxels

# setVoxels

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:512`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L512)

**Usage**

```ts
setVoxels(world, id, edits)
```

`setVoxels(world, id, edits)` applies an atomic batch of occupancy edits to a live voxel grid: each edit sets one grid cell to filled or empty, the last edit for each cell takes precedence, and the grid's collision geometry repacks before the call returns. The call returns `undefined`.

## Import

```ts
import { setVoxels } from '@danielsimonjr/physjs';
```

### Other imports

```ts
The grid handle comes from [addVoxelGrid](addVoxelGrid.md) and the edit list is an array of `VoxelEdit` records `{ cell, filled }`.
```

## Details

- The batch is atomic. Every edit is validated and collected into the target cell set first, and the repack and mass update commit only when the whole batch is consistent, so one rejected edit leaves every collider, handle and world checksum unchanged.
- Each edit is an object with exactly the keys `cell` and `filled` (`RangeError`/`TypeError` otherwise). `cell` holds one signed 32-bit integer grid index per world axis in the grid's own lattice; non-integer indices, magnitudes beyond `2**31 - 1`, non-finite components, and wrong component counts throw before any commit. `filled` must be boolean.
- Edits apply in list order and the last edit for each cell takes precedence. Duplicate or redundant cells count once, so re-filling an already filled cell is harmless.
- If the resulting cell set equals the current occupancy (including an empty `edits` array), the call returns early and republishes nothing, so collider handles and checksums stay untouched.
- Otherwise the grid repacks: the sparse occupancy is re-grown into maximal rectangular solid boxes. A surviving box keeps its collider handle when its lower grid corner is unchanged, so editing a distant cell leaves existing colliders and queries undisturbed, and a merge back into one box retires the split handles.
- On a dynamic body the voxel mass properties update with the cells (`density` per unit cell area or volume times the occupied count). Ordinary compound mass constraints apply after every change: an edit whose result would put the compound centre of mass off the body origin throws `RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false`; make the batch balanced instead. Grids with `contributesMass: false` skip these constraints.
- Lattice neighbors from [combineVoxelStates](combineVoxelStates.md) update automatically before the call returns and edits propagate in both directions. A batch that would make coupled grids overlap throws `RangeError: coupled voxel grids must not overlap` and changes nothing.
- Validation order: the handle must be live (`RangeError: voxel grid handle is not live in this world`), then `edits` must be an array (`TypeError: expected an array of voxel edits`), then each edit record in order.
- Companions: [setVoxel](setVoxel.md) is the one-edit wrapper, [getVoxel](getVoxel.md) reads one cell, [getVoxelColliders](getVoxelColliders.md) and [getVoxelGrid](getVoxelGrid.md) inspect the result, and [removeVoxelGrid](removeVoxelGrid.md) removes the grid.

### TypeScript signatures

```ts
function setVoxels(world: World, id: VoxelGridHandle, edits: readonly VoxelEdit[]): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addVoxelGrid, checksum, combineVoxelStates, createWorld, getMass, getVoxel, getVoxelColliders, getVoxelGrid, setVoxel, setVoxels } from '@danielsimonjr/physjs';
```

### Basic Examples

Fill three cells in one batch: the occupancy list stays sorted and the contiguous run packs into one box collider.

**In[1]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const id = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
setVoxels(w, id, [
  { cell: [-1, 0], filled: true },
  { cell: [1, 0], filled: true },
  { cell: [2, 0], filled: true },
]);
const grid = getVoxelGrid(w, id);
console.log(JSON.stringify(grid.cells));
console.log(getVoxelColliders(w, id).length, getVoxel(w, id, [2, 0]), getVoxel(w, id, [3, 0]));
```
**Out[1]=**
```text
[[-1,0],[0,0],[1,0],[2,0]]
1 true false
```

Edits apply in order and the last edit for each cell wins: the re-filled corner survives while the neighbor is cleared.

**In[2]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const id = addVoxelGrid(w, body, [[0, 0, 0], [1, 0, 0]], [1, 1, 1]);
setVoxels(w, id, [
  { cell: [0, 0, 0], filled: false },
  { cell: [0, 0, 0], filled: true },
  { cell: [1, 0, 0], filled: false },
]);
console.log(JSON.stringify(getVoxelGrid(w, id).cells));
console.log(getVoxelColliders(w, id).length);
```
**Out[2]=**
```text
[[0,0,0]]
1
```

### Scope

The batch is atomic: a valid first edit cannot commit because the second edit holds a malformed cell, and the world is unchanged.

**In[3]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const id = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const before = checksum(w);
try {
  setVoxels(w, id, [
    { cell: [1, 0], filled: true },
    { cell: [5], filled: true },
  ]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(checksum(w) === before, JSON.stringify(getVoxelGrid(w, id).cells));
```
**Out[3]=**
```text
TypeError: voxel index must be an array of 2 numbers; got [5]
true [[0,0]]
```

On a dynamic body mass tracks the edited cells: a batch that would unbalance the compound centre of mass throws, a balanced batch commits.

**In[4]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const b = addBody(w, { type: 'dynamic' });
const id = addVoxelGrid(w, b, [[-1, 0], [0, 0]], [1, 1], { density: 3, origin: [0, -0.5] });
console.log(getMass(w, b));
try {
  setVoxels(w, id, [{ cell: [1, 0], filled: true }]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(getMass(w, b));
setVoxels(w, id, [
  { cell: [-2, 0], filled: true },
  { cell: [1, 0], filled: true },
]);
console.log(getMass(w, b));
setVoxels(w, id, [
  { cell: [-1, 0], filled: false },
  { cell: [0, 0], filled: false },
]);
console.log(getMass(w, b), getVoxelColliders(w, id).length);
```
**Out[4]=**
```text
6
RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false
6
12
6 2
```

### Properties and Relations

A batch whose net effect equals the current occupancy republishes nothing, and `setVoxel` is exactly `setVoxels` with one edit.

**In[5]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const id = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const first = getVoxelColliders(w, id)[0];
setVoxels(w, id, []);
setVoxels(w, id, [{ cell: [0, 0], filled: true }]);
console.log(getVoxelColliders(w, id)[0] === first);
setVoxels(w, id, [{ cell: [0, 0], filled: false }, { cell: [0, 0], filled: true }]);
console.log(getVoxelColliders(w, id)[0] === first);
setVoxel(w, id, [1, 0], true);
console.log(JSON.stringify(getVoxelGrid(w, id).cells));
```
**Out[5]=**
```text
true
true
[[0,0],[1,0]]
```

Repacking is handle-stable: a disconnected outlier allocates a second collider, and merging the two runs back into one box keeps the first handle.

**In[6]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const id = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
console.log(getVoxelColliders(w, id).length);
setVoxels(w, id, [{ cell: [5, 0], filled: true }]);
console.log(JSON.stringify(getVoxelColliders(w, id)));
setVoxels(w, id, [
  { cell: [1, 0], filled: true },
  { cell: [2, 0], filled: true },
  { cell: [3, 0], filled: true },
  { cell: [4, 0], filled: true },
]);
console.log(JSON.stringify(getVoxelColliders(w, id)));
```
**Out[6]=**
```text
1
[1,2]
[1]
```

A coupled lattice neighbor repacks before the call returns, so edits to one grid keep the partner's cells and colliders current.

**In[7]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const b = addVoxelGrid(w, body, [[0, 0]], [1, 1], { origin: [1, 0] });
combineVoxelStates(w, a, b);
setVoxels(w, a, [{ cell: [0, 0], filled: false }]);
console.log(JSON.stringify([getVoxelGrid(w, a).cells, getVoxelGrid(w, b).cells]));
console.log(getVoxelColliders(w, a).length, getVoxelColliders(w, b).length);
```
**Out[7]=**
```text
[[],[[0,0]]]
0 1
```

### Possible Issues

Every malformed batch throws a distinct error before any commit: wrong component count, non-array edits, non-integer and out-of-range indices, non-boolean flags, unknown keys, missing flags, non-object edits, and a stale handle.

**In[8]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const id = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => setVoxels(w, id, [{ cell: [0, 0], filled: true }, { cell: [5], filled: true }]));
attempt(() => setVoxels(w, id, 7));
attempt(() => setVoxels(w, id, [{ cell: [0.5, 0], filled: true }]));
attempt(() => setVoxels(w, id, [{ cell: [2 ** 31, 0], filled: true }]));
attempt(() => setVoxels(w, id, [{ cell: [2, 0], filled: 1 }]));
attempt(() => setVoxels(w, id, [{ cell: [2, 0], filled: true, shape: 'box' }]));
attempt(() => setVoxels(w, id, [{ cell: [2, 0] }]));
attempt(() => setVoxels(w, id, [1]));
attempt(() => setVoxels(w, id + 50, [{ cell: [2, 0], filled: true }]));
console.log(JSON.stringify(getVoxelGrid(w, id).cells));
```
**Out[8]=**
```text
TypeError: voxel index must be an array of 2 numbers; got [5]
TypeError: expected an array of voxel edits
RangeError: voxel indices must be signed 32-bit integers
RangeError: voxel indices must be signed 32-bit integers
TypeError: filled must be boolean
TypeError: voxel edit has no field "shape"; known fields: cell, filled
TypeError: filled must be boolean
TypeError: voxel edit must be an object; got 1
RangeError: voxel grid handle is not live in this world
[[0,0]]
```

A batch that would overlap a coupled neighbor throws and changes no checksum.

**In[9]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const b = addVoxelGrid(w, body, [[0, 0]], [1, 1], { origin: [1, 0] });
combineVoxelStates(w, a, b);
const before = checksum(w);
try {
  setVoxels(w, a, [
    { cell: [0, 0], filled: false },
    { cell: [1, 0], filled: true },
  ]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(checksum(w) === before, JSON.stringify(getVoxelGrid(w, a).cells));
```
**Out[9]=**
```text
RangeError: coupled voxel grids must not overlap
true [[0,0]]
```

## See Also

See [`setVoxel`](setVoxel.md) for the one-edit wrapper, [`addVoxelGrid`](addVoxelGrid.md) for creating the grid, [`getVoxel`](getVoxel.md), [`getVoxelColliders`](getVoxelColliders.md) and [`getVoxelGrid`](getVoxelGrid.md) for reading the result, [`combineVoxelStates`](combineVoxelStates.md) for lattice coupling, and [`removeVoxelGrid`](removeVoxelGrid.md) for removal.

[`setVoxel`](setVoxel.md) · [`addVoxelGrid`](addVoxelGrid.md) · [`getVoxel`](getVoxel.md) · [`getVoxelColliders`](getVoxelColliders.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`combineVoxelStates`](combineVoxelStates.md) · [`setVoxelGridSettings`](setVoxelGridSettings.md) · [`removeVoxelGrid`](removeVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L512`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L512)

<!-- END GENERATED -->
