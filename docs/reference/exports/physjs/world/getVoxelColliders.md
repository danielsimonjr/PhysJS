[PhysJS Reference](../../index.md) / [World](index.md) / getVoxelColliders

# getVoxelColliders

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:219`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L219)

**Usage**

```ts
getVoxelColliders(world, id)
```

`getVoxelColliders(world, id)` lists the packed collider handles of the live voxel grid `id` in packing order as an independent array copy; any id that is not a live grid in this world throws.

## Import

```ts
import { getVoxelColliders } from '@danielsimonjr/physjs';
```

## Details

- The return value is a fresh array copied from the grid record, so mutating the result never changes the grid. Each element is a `ColliderHandle` for one packed rectangle (2-D) or box (3-D) solid whose material and interaction settings are the grid's shared `VoxelSettings`.
- The list follows the packing order: packed boxes are discovered from the lowest remaining occupied cell in sorted canonical cell order (x, then y, then z), so the handles ascend together with their boxes' lower corners regardless of the order the occupancy rows were given in.
- The list is live state, not history. `setVoxel` and `setVoxels` repack the occupancy: a surviving box keeps its collider handle when its lower corner stays on the same cell, and every box lost or moved is removed while each new box mints a fresh handle from the collider counter. Removed handles are not reused, so an occupancy edit can change both the length and the element identities of the list.
- An empty grid registers no colliders, and a grid emptied by edits lists none, so the empty array is a legal answer.
- `RangeError: voxel grid handle is not live in this world` is thrown for any id the grid store does not hold: a handle from a different world, a grid removed with `removeVoxelGrid`, or a grid whose body was removed. Handle numbers live in per-kind stores, so a body handle is also rejected.
- Companions: `addVoxelGrid` attaches grids and `setVoxel` / `setVoxels` edit them, `getParentVoxelGrid` maps a listed handle back to its grid, `getVoxelGrid` and `getBodyVoxelGrids` give the surrounding queries, and `removeVoxelGrid` removes the whole grid with its colliders.

### TypeScript signatures

```ts
function getVoxelColliders(world: World, id: VoxelGridHandle): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addVoxelGrid, createWorld, getCollider, getParentVoxelGrid, getVoxelColliders, removeVoxelGrid, setVoxels } from '@danielsimonjr/physjs';
```

### Basic Examples

List the colliders of a 3-D grid: duplicate cells collapse and adjacent cells pack into one box, and each listed handle maps back to its grid.

**In[1]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0, 0], [1, 0, 0], [1, 0, 0]], [1, 1, 1]);
const cs = getVoxelColliders(w, g);
console.log(JSON.stringify([g, cs, getParentVoxelGrid(w, cs[0])]));
```
**Out[1]=**
```text
[1,[1],1]
```

Two rectangles pack in cell order: the isolated cell packs alone while the adjacent pair merges; each listed handle fetches the packed geometry.

**In[2]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0], [2, 0], [3, 0]], [1, 1]);
const cs = getVoxelColliders(w, g);
const box = getCollider(w, cs[1]);
console.log(JSON.stringify([cs, box.shape.type, [...box.shape.halfExtents], [...box.offset.slice(0, 2)]]));
```
**Out[2]=**
```text
[[1,2],"rectangle",[1,0.5],[3,0.5]]
```

### Scope

An empty template grid lists no colliders, and the returned array is an independent copy: truncating it leaves the grid's list intact.

**In[3]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const empty = addVoxelGrid(w, body, [], [1, 1, 1]);
const g = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const cs = getVoxelColliders(w, g);
cs.length = 0;
console.log(JSON.stringify([getVoxelColliders(w, empty), getVoxelColliders(w, g), cs.length]));
```
**Out[3]=**
```text
[[],[1],0]
```

The list stays a query of live packed state: it grows and keeps identities while a box survives an edit that only extends it.

**In[4]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0], [1, 0]], [1, 1]);
setVoxels(w, g, [{ cell: [2, 0], filled: true }]);
console.log(JSON.stringify(getVoxelColliders(w, g)));
```
**Out[4]=**
```text
[1]
```

### Properties and Relations

Survivor identity across repacks: a box keeps its handle when its lower corner is unchanged, and a moved box mints the next fresh handle.

**In[5]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0], [1, 0], [3, 0]], [1, 1]);
const before = getVoxelColliders(w, g);
setVoxels(w, g, [{ cell: [2, 0], filled: true }]);
const afterMerge = getVoxelColliders(w, g);
setVoxels(w, g, [{ cell: [0, 0], filled: false }]);
const afterMove = getVoxelColliders(w, g);
console.log(JSON.stringify([before, afterMerge, afterMove]));
```
**Out[5]=**
```text
[[1,2],[1],[3]]
```

Rows are sorted before packing, so the handle order follows the boxes' lower corners even for unordered input.

**In[6]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[3, 0], [1, 0]], [1, 1]);
const cs = getVoxelColliders(w, g);
console.log(JSON.stringify([...cs, ...cs.map((h) => getCollider(w, h).offset[0])]));
```
**Out[6]=**
```text
[1,2,1.5,3.5]
```

### Possible Issues

The id must name a live grid in the queried world: a foreign world's handle, a removed grid and a body handle all throw; the throw leaves the world unchanged.

**In[7]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const other = createWorld({ dims: 2, gravity: [0, 0] });
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => getVoxelColliders(other, g));
attempt(() => getVoxelColliders(w, body));
removeVoxelGrid(w, g);
attempt(() => getVoxelColliders(w, g));
```
**Out[7]=**
```text
RangeError: voxel grid handle is not live in this world
RangeError: voxel grid handle is not live in this world
RangeError: voxel grid handle is not live in this world
```

## See Also

See [`addVoxelGrid`](addVoxelGrid.md) for attaching grids, [`setVoxels`](setVoxels.md) for the occupancy edits that repack this list, [`getParentVoxelGrid`](getParentVoxelGrid.md) for the handle-to-grid round trip, [`getVoxelGrid`](getVoxelGrid.md) and [`getVoxel`](getVoxel.md) for occupancy queries, [`getBodyVoxelGrids`](getBodyVoxelGrids.md) for a body's grids, and [`removeVoxelGrid`](removeVoxelGrid.md) for removal.

[`addVoxelGrid`](addVoxelGrid.md) · [`setVoxels`](setVoxels.md) · [`setVoxel`](setVoxel.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`getVoxel`](getVoxel.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`removeVoxelGrid`](removeVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L219`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L219)

<!-- END GENERATED -->
