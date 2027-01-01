[PhysJS Reference](../../index.md) / [World](index.md) / removeVoxelGrid

# removeVoxelGrid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:670`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/voxels.ts#L670)

**Usage**

```ts
removeVoxelGrid(world, id)
```

`removeVoxelGrid(world, id)` removes a voxel grid and all its colliders from the world. The body stays.

## Import

```ts
import { removeVoxelGrid } from '@danielsimonjr/physjs';
```

## Details

- The handle of the grid and the handles of its colliders are no longer valid. The world does not use these handle values again.
- The links to other grids are removed. The faces of these grids at the seam are open again.
- When the grid carries mass, the mass and the inertia of a dynamic body are calculated again from the remaining colliders and the additional mass. When both are absent, the mass is `Infinity`. The removal of a grid with `contributesMass: false` does not change the mass.
- Without an automatic mass frame, a removal that moves the centre of mass away from the body origin throws a `RangeError`, and the grid stays.
- The removal can wake the owner body, the bodies that touched the grid and, for an automatic mass frame, the bodies that are joined to the owner.
- `removeBody` also removes the grids of the body. A separate call is not necessary.
- To keep an empty grid for later cells, use `setVoxels` to empty it.
- A grid handle is a counter value of one world. It holds no world identity. A handle from another world can name an unrelated live grid of `world`. The call then uses that grid and does not throw. A handle that names no live grid of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function removeVoxelGrid(world: World, id: VoxelGridHandle): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addVoxelGrid, combineVoxelStates, createWorld, getBodyVoxelGrids, getMass, getVoxelGrid, hasBody, removeVoxelGrid } from '@danielsimonjr/physjs';
```

### Basic Examples

The grid is removed, and its body stays. The body then has 0 grids.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const id = addVoxelGrid(world, body, [[0, 0], [5, 0]], [1, 1]);
removeVoxelGrid(world, id);
const count = getBodyVoxelGrids(world, body).length;
assert.equal(count, 0);
assert.equal(hasBody(world, body), true);
console.log(count);
```
**Out[1]=**
```text
0
```

### Scope

A linked grid is repaired. The remaining grid has 0 neighbors.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
removeVoxelGrid(world, a);
const count = getVoxelGrid(world, b).neighbors.length;
assert.equal(count, 0);
console.log(count);
```
**Out[2]=**
```text
0
```

### Properties and Relations

`getVoxelGrid` gives `undefined` for the old handle, and a new grid gets a different handle.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const old = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
removeVoxelGrid(world, old);
const record = getVoxelGrid(world, old);
const next = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
assert.equal(record, undefined);
assert.notEqual(next, old);
console.log(record, next !== old);
```
**Out[3]=**
```text
undefined true
```

### Possible Issues

A second removal throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
removeVoxelGrid(world, id);
let message = '';
try {
  removeVoxelGrid(world, id);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: voxel grid handle is not live in this world');
console.log(message);
```
**Out[4]=**
```text
RangeError: voxel grid handle is not live in this world
```

The mass from the body descriptor does not come back. A body with `mass: 7` has 6 kg with the grid and an infinite mass after the removal.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 7 });
const id = addVoxelGrid(world, body, [[-1, 0], [0, 0]], [1, 1], { origin: [0, -0.5], density: 3 });
const before = getMass(world, body);
removeVoxelGrid(world, id);
const after = getMass(world, body);
assert.deepEqual([before, after], [6, Infinity]);
console.log(before, String(after));
```
**Out[5]=**
```text
6 Infinity
```

A grid handle carries no world identity. A handle from world `a` removes an unrelated grid of world `b`, and the grid of world `a` stays.

**In[6]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addVoxelGrid(a, addBody(a, { type: 'static' }), [[0, 0]], [1, 1]);
const other = addVoxelGrid(b, addBody(b, { type: 'static' }), [[0, 0]], [1, 1]);
removeVoxelGrid(b, fromA);
const left = [getVoxelGrid(a, fromA), getVoxelGrid(b, other)].map((grid) => grid !== undefined);
assert.deepEqual(left, [true, false]);
console.log(left);
```
**Out[6]=**
```text
[true,false]
```

## See Also

See [`addVoxelGrid`](addVoxelGrid.md) to make a grid, [`setVoxels`](setVoxels.md) to empty cells, [`separateVoxelStates`](separateVoxelStates.md) to remove a link only, [`removeBody`](removeBody.md), and [`setMassProperties`](setMassProperties.md) to set a mass again.

[`addVoxelGrid`](addVoxelGrid.md) · [`setVoxels`](setVoxels.md) · [`separateVoxelStates`](separateVoxelStates.md) · [`removeBody`](removeBody.md) · [`setMassProperties`](setMassProperties.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L670`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/voxels.ts#L670)

<!-- END GENERATED -->
