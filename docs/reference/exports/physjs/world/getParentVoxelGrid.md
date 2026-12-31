[PhysJS Reference](../../index.md) / [World](index.md) / getParentVoxelGrid

# getParentVoxelGrid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:224`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L224)

**Usage**

```ts
getParentVoxelGrid(world, collider)
```

`getParentVoxelGrid(world, collider)` returns the `VoxelGridHandle` of the voxel grid that owns `collider`, or `undefined`; it is a pure read of the collider record and never throws.

## Import

```ts
import { getParentVoxelGrid } from '@danielsimonjr/physjs';
```

## Details

- Packed voxel colliders carry a `voxel` block on their collider record, and `getParentVoxelGrid` reads exactly `world.colliders.byHandle.get(collider)?.voxel?.grid`. It takes handles only, performs no validation, and mutates nothing; the call works at any time without a `step`.
- `undefined` has three causes: a plain collider created by `addCollider` or `addColliders` (no `voxel` block), a collider that is no longer live (removed with `removeVoxelGrid` or `removeBody`), and a handle that was never live in the world. All three cases return `undefined` rather than throwing, so a returned handle can be fed straight into `getVoxel` or `getVoxelColliders` only after a truthiness check.
- One grid owns many packed colliders: every collider listed by `getVoxelColliders(world, grid)` maps back to the same `grid`, and every collider on a body can be attributed per grid with `getBodyVoxelGrids`.
- The mapping stays stable across occupancy edits: a packed box that keeps its lower corner through `setVoxel` and `setVoxels` keeps its collider handle, so the same handle keeps mapping to the grid. A repack that moves a box's lower corner retires the old collider and mints a new one; the retired handle then maps to `undefined` and the new handle maps to the same grid.
- Ownership is managed by the grid: a packed collider cannot be removed or reshaped on its own (`removeCollider`, `setColliderShape` and `setColliderMaterial` on it throw `RangeError: edit the parent voxel grid instead of its packed collider`), and `getParentVoxelGrid` is the query that turns a collider handle — for example from a `raycast` or `pointQuery` hit — into the grid handle to target with `setVoxel`, `setVoxels`, `setVoxelGridSettings` or `removeVoxelGrid`.
- Companions: `getVoxelColliders` is the inverse direction (grid to its collider handles), `getVoxelGrid` copies one grid record, `getBodyVoxelGrids` lists the grids on a body, and `getCollider` reads the collider record the block came from.

### TypeScript signatures

```ts
function getParentVoxelGrid(world: World, collider: ColliderHandle): VoxelGridHandle | undefined
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addVoxelGrid, createWorld, getBodyVoxelGrids, getParentVoxelGrid, getVoxelColliders, raycast, removeCollider, removeVoxelGrid, setVoxel } from '@danielsimonjr/physjs';
```

### Basic Examples

Every collider of a grid maps back to the same grid handle, whatever its packed box.

**In[1]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0], [2, 0]], [1, 1]);
const cols = getVoxelColliders(w, g);
console.log(JSON.stringify([g, cols, cols.map((c) => getParentVoxelGrid(w, c))]));
```
**Out[1]=**
```text
[1,[1,2],[1,1]]
```

A plain collider added with `addCollider` has no parent grid, while a packed collider has exactly one.

**In[2]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const packed = getVoxelColliders(w, g)[0];
const plain = addCollider(w, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
console.log([packed, getParentVoxelGrid(w, packed) === g, plain, getParentVoxelGrid(w, plain) === undefined].join(' '));
```
**Out[2]=**
```text
1 true 2 true
```

### Scope

Ownership is per grid, not per body: two grids on two static bodies distinguish their colliders, and `getBodyVoxelGrids` agrees on both bodies.

**In[3]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(w, { type: 'static' });
const b = addBody(w, { type: 'static' });
const ga = addVoxelGrid(w, a, [[0, 0]], [1, 1]);
const gb = addVoxelGrid(w, b, [[0, 0]], [2, 1], { origin: [10, 0] });
console.log(JSON.stringify([getParentVoxelGrid(w, getVoxelColliders(w, ga)[0]), getParentVoxelGrid(w, getVoxelColliders(w, gb)[0]), getBodyVoxelGrids(w, a), getBodyVoxelGrids(w, b)]));
```
**Out[3]=**
```text
[1,2,[1],[2]]
```

### Properties and Relations

A packed box that keeps its lower corner through an occupancy edit keeps its collider handle, so the parent mapping survives the edit.

**In[4]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0], [1, 0]], [1, 1]);
const before = getVoxelColliders(w, g)[0];
setVoxel(w, g, [2, 0], true);
console.log(JSON.stringify([before, getVoxelColliders(w, g), getParentVoxelGrid(w, before) === g]));
setVoxel(w, g, [-1, 0], true);
const grown = getVoxelColliders(w, g);
console.log(JSON.stringify([grown, getParentVoxelGrid(w, before) === undefined, getParentVoxelGrid(w, grown[0]) === g]));
```
**Out[4]=**
```text
[1,[1],true]
[[2],true,true]
```

Attribute a `raycast` hit to its grid: both packed boxes of one grid report the same parent handle.

**In[5]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0], [2, 0]], [1, 1]);
const first = raycast(w, [0.5, 2], [0, -3]);
const second = raycast(w, [2.5, 2], [0, -3]);
console.log(JSON.stringify([first.collider, first.body, first.distance, getParentVoxelGrid(w, first.collider)]));
console.log(JSON.stringify([second.collider, second.distance, getParentVoxelGrid(w, second.collider)]));
```
**Out[5]=**
```text
[1,0,1,1]
[2,1,1]
```

### Possible Issues

`undefined` instead of an error: a removed grid's collider, and a handle never live in the world, both read as undefined rather than throwing.

**In[6]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const c = getVoxelColliders(w, g)[0];
removeVoxelGrid(w, g);
const show = (x) => (x === undefined ? 'undefined' : String(x));
console.log([c, show(getParentVoxelGrid(w, c)), show(getParentVoxelGrid(w, 99))].join(' '));
```
**Out[6]=**
```text
1 undefined undefined
```

A packed collider is managed by its grid: direct removal throws, and `getParentVoxelGrid` names the grid to target instead.

**In[7]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const c = getVoxelColliders(w, g)[0];
try {
  removeCollider(w, c);
} catch (e) {
  console.log(e.name + ': ' + e.message + ' (grid ' + getParentVoxelGrid(w, c) + ')');
}
```
**Out[7]=**
```text
RangeError: edit the parent voxel grid instead of its packed collider (grid 1)
```

## See Also

See [`getVoxelColliders`](getVoxelColliders.md) for the inverse mapping, [`getVoxelGrid`](getVoxelGrid.md) and [`getBodyVoxelGrids`](getBodyVoxelGrids.md) for the other grid queries, [`addVoxelGrid`](addVoxelGrid.md) for what owns colliders, [`setVoxels`](setVoxels.md) and [`removeVoxelGrid`](removeVoxelGrid.md) for the edits a parent handle unlocks, and [`raycast`](raycast.md) for query hits that carry collider handles.

[`getVoxelColliders`](getVoxelColliders.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`addVoxelGrid`](addVoxelGrid.md) · [`setVoxels`](setVoxels.md) · [`removeVoxelGrid`](removeVoxelGrid.md) · [`raycast`](../collision/raycast.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L224`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L224)

<!-- END GENERATED -->
