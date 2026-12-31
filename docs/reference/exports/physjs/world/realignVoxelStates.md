[PhysJS Reference](../../index.md) / [World](index.md) / realignVoxelStates

# realignVoxelStates

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:619`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L619)

**Usage**

```ts
realignVoxelStates(world, a, b)
```

`realignVoxelStates(world, a, b)` stores the current offset between two voxel grids that `combineVoxelStates` linked on two bodies. Later edits use the new offset.

## Import

```ts
import { realignVoxelStates } from '@danielsimonjr/physjs';
```

## Details

- The link holds an offset in whole cells from the time of `combineVoxelStates`. When a body moves, the stored offset stays the same until this call.
- Edits are checked against the stored offset. With an old offset, an edit can be refused although there is free space.
- Contacts do not need this call. They use the current poses, also at a new offset of whole cells.
- The current offset must be a whole number of cells on each axis, and the two bodies must have the same orientation. If not, the call throws a `RangeError`.
- Filled cells must not overlap at the new offset. If they do, the call throws a `RangeError`.
- The function does not move a body and does not change a cell. When the offset is the same as the stored one, nothing changes.
- The pair must be linked by `combineVoxelStates` and must be on two bodies. For an unlinked pair, a surface link or a pair on one body, the call throws a `RangeError`.
- The change is atomic. When a check fails, the call throws and the world does not change.
- The grid handles are counter values of one world. They hold no world identity. A handle from another world can name an unrelated live grid of `world`. The call then uses that grid and does not throw. A handle that names no live grid of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function realignVoxelStates(world: World, a: VoxelGridHandle, b: VoxelGridHandle): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addVoxelGrid, combineVoxelStates, createWorld, getVoxelColliders, getVoxelGrid, linkVoxelSurfaces, overlap, realignVoxelStates, setPosition, setVoxel } from '@danielsimonjr/physjs';
```

### Basic Examples

The left body moves 1 m to the left, so the offset changes from 1 cell to 2 cells. The record changes only after the call.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
setPosition(world, left, [-2, 0]);
const before = getVoxelGrid(world, a).neighborShifts.get(b);
realignVoxelStates(world, a, b);
const after = getVoxelGrid(world, a).neighborShifts.get(b);
assert.deepEqual([before, after], [[1, 0], [2, 0]]);
console.log(before, after);
```
**Out[1]=**
```text
[1,0] [2,0]
```

### Scope

In 3-D the offset has 3 components. After a move of the first body by 2 cells along y, the offset is `[1, -2, 0]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const left = addBody(world, { type: 'static', position: [-1, 0, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(world, right, [[0, 0, 0]], [1, 1, 1]);
combineVoxelStates(world, a, b);
setPosition(world, left, [-1, 2, 0]);
realignVoxelStates(world, a, b);
const shift = getVoxelGrid(world, a).neighborShifts.get(b);
assert.deepEqual(shift, [1, -2, 0]);
console.log(shift);
```
**Out[2]=**
```text
[1,-2,0]
```

### Properties and Relations

After a move there is a free cell between the chunks. The edit that fills it is refused until the offset is stored again. The grid then has 2 cells.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
setPosition(world, left, [-2, 0]);
assert.throws(() => setVoxel(world, a, [1, -1], true), /must not overlap/);
realignVoxelStates(world, a, b);
setVoxel(world, a, [1, -1], true);
const count = getVoxelGrid(world, a).cells.length;
assert.equal(count, 2);
console.log(count);
```
**Out[3]=**
```text
2
```

The collider handles stay the same, because the boxes do not change.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
const before = getVoxelColliders(world, a);
setPosition(world, left, [-3, 0]);
realignVoxelStates(world, a, b);
const same = getVoxelColliders(world, a).every((h, i) => h === before[i]);
assert.equal(before.length, 1);
assert.equal(same, true);
console.log(same);
```
**Out[4]=**
```text
true
```

### Possible Issues

An offset of 2.25 cells cannot be stored. Move the body to a whole cell first.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
setPosition(world, left, [-2.25, 0]);
let message = '';
try {
  realignVoxelStates(world, a, b);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: voxel origins must differ by whole cells');
assert.deepEqual(getVoxelGrid(world, a).neighborShifts.get(b), [1, 0]);
console.log(message);
```
**Out[5]=**
```text
RangeError: voxel origins must differ by whole cells
```

A surface link has no stored offset, and the call throws.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
linkVoxelSurfaces(world, a, b);
let message = '';
try {
  realignVoxelStates(world, a, b);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: expected linked grids on distinct bodies');
console.log(message);
```
**Out[6]=**
```text
RangeError: expected linked grids on distinct bodies
```

A grid handle carries no world identity. Two handles from the world `first` change the offset of the 2 unrelated grids of the world `second` to 3 cells.

**In[7]:=**
```ts
const make = () => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const grids = [-1, 0].map((x) =>
    addVoxelGrid(world, addBody(world, { type: 'static', position: [x, 0] }), [[0, 0]], [1, 1])
  );
  return { world, grids };
};
const first = make();
const second = make();
combineVoxelStates(second.world, ...second.grids);
setPosition(second.world, getVoxelGrid(second.world, second.grids[0]).body, [-3, 0]);
realignVoxelStates(second.world, ...first.grids);
const shift = getVoxelGrid(second.world, second.grids[0]).neighborShifts.get(second.grids[1]);
assert.deepEqual(shift, [3, 0]);
console.log(shift);
```
**Out[7]=**
```text
[3,0]
```

## See Also

See [`combineVoxelStates`](combineVoxelStates.md) to make the link, [`separateVoxelStates`](separateVoxelStates.md) to remove it, [`linkVoxelSurfaces`](linkVoxelSurfaces.md) for offsets that are not whole cells, [`setPosition`](setPosition.md), and [`getVoxelGrid`](getVoxelGrid.md).

[`combineVoxelStates`](combineVoxelStates.md) · [`separateVoxelStates`](separateVoxelStates.md) · [`linkVoxelSurfaces`](linkVoxelSurfaces.md) · [`setPosition`](setPosition.md) · [`getVoxelGrid`](getVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L619`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L619)

<!-- END GENERATED -->
