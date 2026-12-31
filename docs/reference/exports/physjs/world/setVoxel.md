[PhysJS Reference](../../index.md) / [World](index.md) / setVoxel

# setVoxel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:530`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L530)

**Usage**

```ts
setVoxel(world, id, cell, filled)
```

`setVoxel(world, id, cell, filled)` fills or empties one cell of a voxel grid and updates the colliders of the grid. It is the same as `setVoxels` with one edit.

## Import

```ts
import { setVoxel } from '@danielsimonjr/physjs';
```

## Details

- `cell` holds grid indices, not a position in metres: `[i, j]` in 2-D and `[i, j, k]` in 3-D. Negative indices are correct.
- Each index is a whole number in the signed 32-bit range. A fractional index or an index out of range throws a `RangeError`.
- `filled` must be `true` or `false`. Any other value throws a `TypeError`.
- When the cell already has this value, the function changes nothing.
- The grid grows as necessary. A distant cell makes one more box and no geometry between the boxes.
- Each call packs the grid again. Use `setVoxels` for many cells.
- The change is atomic. When a check fails, the call throws and the world does not change.
- On a dynamic body the mass and the inertia follow the filled cells, unless `contributesMass` is `false`. Without an automatic mass frame, the centre of mass must stay at the body origin. An edit that moves it throws a `RangeError`.
- The call can wake the owner body, and the bodies that touch the changed boxes or are now reached by them. The stored contact impulses of the changed boxes are removed.
- A grid handle is a counter value of one world. It holds no world identity. A handle from another world can name an unrelated live grid of `world`. The call then uses that grid and does not throw. A handle that names no live grid of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setVoxel(world: World, id: VoxelGridHandle, cell: NumericInput, filled: boolean): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addVoxelGrid, checksum, createWorld, getVoxel, getVoxelColliders, getVoxelGrid, isSleeping, setVoxel, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Fill a cell and make it empty again.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
setVoxel(world, id, [1, 0], true);
const filled = getVoxel(world, id, [1, 0]);
setVoxel(world, id, [1, 0], false);
const emptied = getVoxel(world, id, [1, 0]);
assert.deepEqual([filled, emptied], [true, false]);
console.log(filled, emptied);
```
**Out[1]=**
```text
true false
```

### Scope

A distant cell in a 3-D grid costs one box only. The grid has 2 colliders.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0, 0]], [1, 1, 1]);
setVoxel(world, id, [1000000, -1000000, 0], true);
const count = getVoxelColliders(world, id).length;
assert.equal(count, 2);
console.log(count);
```
**Out[2]=**
```text
2
```

### Properties and Relations

An edit that removes the support wakes a sleeping body.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, -1]], [1, 1]);
const ball = addBody(world, { type: 'dynamic', position: [0.5, 0.25] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
step(world, 0.01);
sleepBody(world, ball);
const before = isSleeping(world, ball);
setVoxel(world, id, [0, -1], false);
const after = isSleeping(world, ball);
assert.deepEqual([before, after], [true, false]);
console.log(before, after);
```
**Out[3]=**
```text
true false
```

A repeated edit changes nothing, so the checksum is the same.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
const before = checksum(world);
setVoxel(world, id, [0, 0], true);
const same = checksum(world) === before;
assert.equal(same, true);
console.log(same);
```
**Out[4]=**
```text
true
```

### Possible Issues

The indices are not metres. With cells of 0.5 m, the point x = 1.2 m is in cell 2. The value 1.2 itself throws a `RangeError`.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [0.5, 0.5]);
let message = '';
try {
  setVoxel(world, id, [1.2, 0], true);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: voxel indices must be signed 32-bit integers');
const cell = [Math.floor(1.2 / 0.5), 0];
setVoxel(world, id, cell, true);
assert.deepEqual(getVoxelGrid(world, id).cells, [[0, 0], [2, 0]]);
console.log(message);
console.log(cell);
```
**Out[5]=**
```text
RangeError: voxel indices must be signed 32-bit integers
[2,0]
```

A grid handle carries no world identity. A handle from world `a` fills a cell of an unrelated grid of world `b`, which then has 2 cells.

**In[6]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addVoxelGrid(a, addBody(a, { type: 'static' }), [[0, 0]], [1, 1]);
const other = addVoxelGrid(b, addBody(b, { type: 'static' }), [[0, 0]], [1, 1]);
setVoxel(b, fromA, [4, 4], true);
const counts = [getVoxelGrid(a, fromA).cells.length, getVoxelGrid(b, other).cells.length];
assert.deepEqual(counts, [1, 2]);
console.log(counts);
```
**Out[6]=**
```text
[1,2]
```

## See Also

See [`setVoxels`](setVoxels.md) for many cells in one operation, [`getVoxel`](getVoxel.md) to read a cell, [`getVoxelColliders`](getVoxelColliders.md), [`removeVoxelGrid`](removeVoxelGrid.md), and [`addVoxelGrid`](addVoxelGrid.md).

[`setVoxels`](setVoxels.md) · [`getVoxel`](getVoxel.md) · [`getVoxelColliders`](getVoxelColliders.md) · [`removeVoxelGrid`](removeVoxelGrid.md) · [`addVoxelGrid`](addVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L530`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L530)

<!-- END GENERATED -->
