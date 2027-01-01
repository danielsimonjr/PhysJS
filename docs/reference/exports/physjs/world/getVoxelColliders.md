[PhysJS Reference](../../index.md) / [World](index.md) / getVoxelColliders

# getVoxelColliders

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:220`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/voxels.ts#L220)

**Usage**

```ts
getVoxelColliders(world, id)
```

`getVoxelColliders(world, id)` returns the handles of the colliders that a voxel grid owns, as a new array.

## Import

```ts
import { getVoxelColliders } from '@danielsimonjr/physjs';
```

## Details

- The grid joins adjacent cells into boxes, and each box is one collider. The number of colliders can thus be much smaller than the number of cells.
- An empty grid has no colliders, so the result is an empty array.
- An edit of the cells can change the list. A box keeps its handle when its lower corner does not move. Other boxes get new handles. Read the list again after each edit.
- The colliders are ordinary colliders for queries, contacts and `getCollider`. Functions that edit or remove one of them throw a `RangeError`. Edit the grid instead.
- `getParentVoxelGrid` does the reverse operation.
- A grid handle is a counter value of one world. It holds no world identity. A handle from another world can name an unrelated live grid of `world`. The call then uses that grid and does not throw. A handle that names no live grid of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getVoxelColliders(world: World, id: VoxelGridHandle): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addVoxelGrid, createWorld, getCollider, getParentVoxelGrid, getVoxelColliders, removeCollider, setVoxel, setVoxels } from '@danielsimonjr/physjs';
```

### Basic Examples

A row of 3 cells is 1 box, so the grid has 1 collider.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0], [1, 0], [2, 0]], [1, 1]);
const count = getVoxelColliders(world, id).length;
assert.equal(count, 1);
console.log(count);
```
**Out[1]=**
```text
1
```

### Scope

When the middle cell of the row is removed, 2 boxes remain. An empty grid has 0 colliders.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0], [1, 0], [2, 0]], [1, 1]);
setVoxel(world, id, [1, 0], false);
const split = getVoxelColliders(world, id).length;
setVoxels(world, id, [0, 2].map((x) => ({ cell: [x, 0], filled: false })));
const empty = getVoxelColliders(world, id).length;
assert.deepEqual([split, empty], [2, 0]);
console.log({ split, empty });
```
**Out[2]=**
```text
{"split":2,"empty":0}
```

### Properties and Relations

Each collider leads back to its grid with `getParentVoxelGrid`. This is true for both of the 2 colliders.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0], [5, 0]], [1, 1]);
const parents = getVoxelColliders(world, id).map((h) => getParentVoxelGrid(world, h));
assert.equal(parents.length, 2);
assert.ok(parents.every((parent) => parent === id));
console.log(parents.length);
```
**Out[3]=**
```text
2
```

### Possible Issues

A handle can become old after an edit. A cell added on the right keeps the lower corner and the handle. A cell added on the left moves the corner, and the box gets a new handle.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
const [first] = getVoxelColliders(world, id);
setVoxel(world, id, [1, 0], true);
const afterRight = getVoxelColliders(world, id)[0] === first;
setVoxel(world, id, [-1, 0], true);
const afterLeft = getVoxelColliders(world, id)[0] === first;
assert.deepEqual([afterRight, afterLeft], [true, false]);
assert.equal(getCollider(world, first), undefined);
console.log({ afterRight, afterLeft });
```
**Out[4]=**
```text
{"afterRight":true,"afterLeft":false}
```

A packed collider cannot be removed on its own.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
const [part] = getVoxelColliders(world, id);
let message = '';
try {
  removeCollider(world, part);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: edit the parent voxel grid instead of its packed collider');
console.log(message);
```
**Out[5]=**
```text
RangeError: edit the parent voxel grid instead of its packed collider
```

A grid handle carries no world identity. A handle from world `a` reads the 2 colliders of an unrelated grid of world `b`.

**In[6]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addVoxelGrid(a, addBody(a, { type: 'static' }), [[0, 0]], [1, 1]);
addVoxelGrid(b, addBody(b, { type: 'static' }), [[0, 0], [5, 0]], [1, 1]);
const count = getVoxelColliders(b, fromA).length;
assert.equal(count, 2);
console.log(count);
```
**Out[6]=**
```text
2
```

## See Also

See [`getParentVoxelGrid`](getParentVoxelGrid.md) for the reverse operation, [`getVoxelGrid`](getVoxelGrid.md) for the complete record, [`getCollider`](getCollider.md), [`setVoxels`](setVoxels.md), and [`addVoxelGrid`](addVoxelGrid.md).

[`getParentVoxelGrid`](getParentVoxelGrid.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`getCollider`](getCollider.md) · [`setVoxels`](setVoxels.md) · [`addVoxelGrid`](addVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L220`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/voxels.ts#L220)

<!-- END GENERATED -->
