[PhysJS Reference](../../index.md) / [World](index.md) / getParentVoxelGrid

# getParentVoxelGrid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:225`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/voxels.ts#L225)

**Usage**

```ts
getParentVoxelGrid(world, collider)
```

`getParentVoxelGrid(world, collider)` returns the handle of the voxel grid that owns `collider`, or `undefined` when no grid owns it.

## Import

```ts
import { getParentVoxelGrid } from '@danielsimonjr/physjs';
```

## Details

- Use the function after a ray cast or a contact to find the grid that was hit.
- The result is `undefined` for an ordinary collider.
- The result is also `undefined` when no live collider has this handle. The function does not throw.
- The function gives the grid and not the cell. One collider can cover many cells. To find the cell of a hit, convert the hit point to the authored body frame, move it a small distance into the solid, subtract the grid origin, divide by the cell size and round down.
- A collider handle is a counter value of one world and holds no world identity. A handle from another world can name an unrelated live collider of `world`, and the call then gives the grid of that collider.

### TypeScript signatures

```ts
function getParentVoxelGrid(world: World, collider: ColliderHandle): VoxelGridHandle | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addVoxelGrid, createWorld, getParentVoxelGrid, getVoxelColliders, raycast, setVoxel } from '@danielsimonjr/physjs';
```

### Basic Examples

The packed collider belongs to the grid. An ordinary collider on the same body belongs to no grid.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const id = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
const plain = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const [part] = getVoxelColliders(world, id);
const found = getParentVoxelGrid(world, part) === id;
const none = getParentVoxelGrid(world, plain);
assert.equal(found, true);
assert.equal(none, undefined);
console.log(found, none);
```
**Out[1]=**
```text
true undefined
```

### Scope

Find the grid under a ray. A ray down from `[2.5, 5]` hits the top at y = 1.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const id = addVoxelGrid(world, body, [[0, 0], [1, 0], [2, 0]], [1, 1]);
const hit = raycast(world, [2.5, 5], [0, -1]);
assert.equal(getParentVoxelGrid(world, hit.collider), id);
assert.ok(Math.abs(hit.point[1] - 1) < 1e-9);
console.log(hit.point[1].toFixed(6));
```
**Out[2]=**
```text
1.000000
```

### Properties and Relations

The function is the reverse of `getVoxelColliders`. The parent of each of the 2 colliders is the same grid.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0], [4, 0]], [1, 1]);
const parents = getVoxelColliders(world, id).map((h) => getParentVoxelGrid(world, h));
const same = parents.every((parent) => parent === id);
assert.equal(parents.length, 2);
assert.equal(same, true);
console.log(same);
```
**Out[3]=**
```text
true
```

### Possible Issues

A handle that an edit removed gives `undefined` and not an error.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
const [part] = getVoxelColliders(world, id);
setVoxel(world, id, [0, 0], false);
const parent = getParentVoxelGrid(world, part);
assert.equal(parent, undefined);
console.log(parent);
```
**Out[4]=**
```text
undefined
```

A collider handle carries no world identity. An ordinary collider of world `a` has the same handle as a packed collider of world `b`, so the call finds the unrelated grid.

**In[5]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addCollider(a, addBody(a, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const grid = addVoxelGrid(b, addBody(b, { type: 'static' }), [[0, 0]], [1, 1]);
assert.equal(getParentVoxelGrid(a, fromA), undefined);
const wrong = getParentVoxelGrid(b, fromA) === grid;
assert.equal(wrong, true);
console.log(wrong);
```
**Out[5]=**
```text
true
```

## See Also

See [`getVoxelColliders`](getVoxelColliders.md) for the reverse operation, [`getBodyVoxelGrids`](getBodyVoxelGrids.md) for the grids of a body, [`getVoxelGrid`](getVoxelGrid.md), and [`raycast`](../collision/raycast.md).

[`getVoxelColliders`](getVoxelColliders.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`raycast`](../collision/raycast.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L225`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/voxels.ts#L225)

<!-- END GENERATED -->
