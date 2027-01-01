[PhysJS Reference](../../index.md) / [World](index.md) / getBodyVoxelGrids

# getBodyVoxelGrids

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:233`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/voxels.ts#L233)

**Usage**

```ts
getBodyVoxelGrids(world, body)
```

`getBodyVoxelGrids(world, body)` returns the handles of the voxel grids that are attached to `body`, as a new array.

## Import

```ts
import { getBodyVoxelGrids } from '@danielsimonjr/physjs';
```

## Details

- A body can have more than one grid. Each grid has its own origin, cell size and settings.
- A grid without filled cells is also in the list, because the grid is still attached.
- A body without grids gives an empty array.
- The function examines all grids of the world. It does not include grids that are linked but are on a different body.
- `removeBody` removes the grids of the body.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getBodyVoxelGrids(world: World, body: BodyHandle): VoxelGridHandle[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addVoxelGrid, combineVoxelStates, createWorld, getBodyVoxelGrids, getVoxelColliders, getVoxelGrid, setVoxel } from '@danielsimonjr/physjs';
```

### Basic Examples

A body with 2 grids gives 2 handles.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
const b = addVoxelGrid(world, body, [[0, 0]], [2, 2], { origin: [5, 0] });
const grids = getBodyVoxelGrids(world, body);
assert.deepEqual(grids, [a, b]);
console.log(grids.length);
```
**Out[1]=**
```text
2
```

### Scope

An empty grid is still attached. The count stays 1 after the last cell is removed.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const id = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
setVoxel(world, id, [0, 0], false);
const count = getBodyVoxelGrids(world, body).length;
assert.equal(count, 1);
assert.equal(getVoxelColliders(world, id).length, 0);
console.log(count);
```
**Out[2]=**
```text
1
```

### Properties and Relations

Collect the colliders of all grids of a body. The 2 grids have 3 colliders together.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
addVoxelGrid(world, body, [[0, 0], [2, 0]], [1, 1]);
addVoxelGrid(world, body, [[0, 0]], [1, 1], { origin: [0, 5] });
const parts = getBodyVoxelGrids(world, body).flatMap((id) => getVoxelColliders(world, id));
assert.equal(parts.length, 3);
console.log(parts.length);
```
**Out[3]=**
```text
3
```

### Possible Issues

A linked grid on another body is not in the list. Read `neighbors` of the grid record to find it.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, 0]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, 0]], [1, 1]);
combineVoxelStates(world, a, b);
const own = getBodyVoxelGrids(world, left).length;
const linked = getVoxelGrid(world, a).neighbors.length;
assert.deepEqual(getBodyVoxelGrids(world, left), [a]);
assert.deepEqual([own, linked], [1, 1]);
console.log({ own, linked });
```
**Out[4]=**
```text
{"own":1,"linked":1}
```

A body handle carries no world identity. A handle from world `a` reads the 1 grid of an unrelated body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'static' });
addVoxelGrid(b, addBody(b, { type: 'static' }), [[0, 0]], [1, 1]);
const count = getBodyVoxelGrids(b, fromA).length;
assert.equal(count, 1);
console.log(count);
```
**Out[5]=**
```text
1
```

## See Also

See [`addVoxelGrid`](addVoxelGrid.md) to attach a grid, [`getVoxelGrid`](getVoxelGrid.md) for the record, [`getParentVoxelGrid`](getParentVoxelGrid.md) for the grid of a collider, and [`removeVoxelGrid`](removeVoxelGrid.md).

[`addVoxelGrid`](addVoxelGrid.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`removeVoxelGrid`](removeVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L233`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/voxels.ts#L233)

<!-- END GENERATED -->
