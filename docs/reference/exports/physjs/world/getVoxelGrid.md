[PhysJS Reference](../../index.md) / [World](index.md) / getVoxelGrid

# getVoxelGrid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:213`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L213)

**Usage**

```ts
getVoxelGrid(world, id)
```

`getVoxelGrid(world, id)` returns an independent deep copy of the `VoxelGridRecord` stored for voxel grid `id`, or `undefined` when `id` is not a live voxel grid handle in `world`.

## Import

```ts
import { getVoxelGrid } from '@danielsimonjr/physjs';
```

## Details

- The record carries: `body` (owning `BodyHandle`; the first body of a fresh world is `0`), `origin` (lower corner of cell zero, body-local metres), `voxelSize` (metres per axis per cell), `cells` (occupied cells as one integer index row `[x], [x, y] or [x, y, z]` per cell, in canonical sorted order with duplicates collapsed), `settings` (the shared `VoxelSettings`, with `density` defaulting to 1 in kg/m^3 in a 3-D world and kg/m^2 in a 2-D world), `neighbors` (lattice-coupled grid handles, sorted), `surfaceNeighbors` (optional sorted handles linked across a touching face), `neighborShifts` (optional `Map` of rest offsets in whole cells for links to grids on other bodies, keyed by grid handle) and `handles` (the `ColliderHandle` of each packed solid).
- The copy is made with `structuredClone`, so it is fully detached: editing the record, its arrays, its `settings` or its `neighborShifts` map does not touch the world, and later world edits leave the returned copy stale. Treat the copy as read-only data.
- The call never throws. A handle that was never minted, a grid removed with `removeVoxelGrid`, or an owner body removed with `removeBody` all yield `undefined`, even in a world with no voxel grids at all. This differs from `getVoxelColliders`, `getVoxel` and the other live-handle queries, which throw `RangeError: voxel grid handle is not live in this world` in the same situations.
- `handles` counts packed boxes, not single cells: `publish` merges face-adjacent cells grown greedily in X, then Y, then Z into one rectangular occlusion block, so two adjacent cells may pack into one collider while two distant cells stay separate.
- `neighborShifts` is a plain `Map`, not an object: `JSON.stringify` renders it as `{}`; convert with `Object.fromEntries` to serialize. Keys are grid handles and values are the integer-cell offsets of the peer grid relative to this grid at the rest pose.
- Companions: `addVoxelGrid` attaches a grid, `setVoxels` and `setVoxelGridSettings` edit occupancy and shared settings, `getVoxel` tests one cell by binary search, `getVoxelColliders` lists the live collider handles, `getParentVoxelGrid` and `getBodyVoxelGrids` map between bodies, colliders and grids, `combineVoxelStates` and `linkVoxelSurfaces` establish the coupling links this function reads back, and `VoxelGridRecord` is the returned type. Reading `cells` out of the record is the canonical way to feed `voxels()` or `principalCompound` when reconstructing the packing.

### TypeScript signatures

```ts
function getVoxelGrid(world: World, id: VoxelGridHandle): VoxelGridRecord
```

## Examples

Additional imports for these examples

```ts
import { addBody, addVoxelGrid, combineVoxelStates, createWorld, getVoxel, getVoxelColliders, getVoxelGrid, removeBody, removeVoxelGrid, setVoxels } from '@danielsimonjr/physjs';
```

### Basic Examples

Read back the full record of a freshly attached grid: owner (body handle `0` in a fresh world), layout in body-local metres, canonical cells, packed handles and shared settings.

**In[1]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[1, 0], [0, 0]], [1, 2], { origin: [3, 4], friction: 0.4 });
const rec = getVoxelGrid(w, g);
console.log(JSON.stringify([g, rec.body, rec.origin, rec.voxelSize, rec.cells, rec.handles.length, rec.settings.friction, rec.settings.density]));
```
**Out[1]=**
```text
[1,0,[3,4],[1,2],[[0,0],[1,0]],1,0.4,1]
```

Edits to the returned copy stay in the copy: the world's occupancy, settings and colliders are untouched.

**In[2]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0]], [1, 1], { friction: 0.4 });
const rec = getVoxelGrid(w, g);
rec.cells.push([9, 9]);
rec.settings.friction = 9;
console.log(JSON.stringify([getVoxel(w, g, [9, 9]), getVoxelGrid(w, g).cells.length, getVoxelGrid(w, g).settings.friction, getVoxelColliders(w, g)]));
```
**Out[2]=**
```text
[false,1,0.4,[1]]
```

### Scope

A template-only grid (empty occupancy) still has a full live record with no cells and no colliders.

**In[3]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const empty = addVoxelGrid(w, body, [], [1, 1, 1]);
const rec = getVoxelGrid(w, empty);
console.log(JSON.stringify([empty, rec.cells, rec.handles, rec.neighbors]));
```
**Out[3]=**
```text
[1,[],[],[]]
```

Unknown, removed and orphaned handles return `undefined` instead of throwing: removal by `removeVoxelGrid`, by `removeBody` of the owner, and never-minted handles all read as absent.

**In[4]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const other = addBody(w, { type: 'static' });
const alien = addVoxelGrid(w, other, [[0, 0]], [1, 1]);
console.log(typeof getVoxelGrid(w, 999));
removeVoxelGrid(w, g);
console.log(typeof getVoxelGrid(w, g));
removeBody(w, other);
console.log(typeof getVoxelGrid(w, alien));
```
**Out[4]=**
```text
undefined
undefined
undefined
```

### Properties and Relations

A record is a snapshot: occupying a distant cell after the read changes the live grid, while the already-returned record keeps its old shape; the new occupancy repacks to as many colliders as there are disjoint cells.

**In[5]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const before = getVoxelGrid(w, g);
setVoxels(w, g, [{ cell: [9, 9], filled: true }]);
const after = getVoxelGrid(w, g);
console.log(JSON.stringify([before.cells.length, before.cells[0], after.cells.length, after.cells.length === getVoxelColliders(w, g).length]));
```
**Out[5]=**
```text
[1,[0,0],2,true]
```

Read the coupling state written by `combineVoxelStates` across two bodies: `neighbors` lists the peer handle and `neighborShifts` stores the origin of the peer relative to this grid in whole cells, negated on the other side.

**In[6]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(w, { type: 'static', position: [-2, 0] });
const right = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, left, [[0, 0]], [1, 1]);
const b = addVoxelGrid(w, right, [[0, 0]], [1, 1]);
combineVoxelStates(w, a, b);
console.log(JSON.stringify(getVoxelGrid(w, a).neighbors));
console.log(JSON.stringify(Object.fromEntries(getVoxelGrid(w, a).neighborShifts)));
console.log(JSON.stringify(getVoxelGrid(w, b).neighborShifts.get(a)));
```
**Out[6]=**
```text
[2]
{"2":[2,0]}
[-2,0]
```

### Possible Issues

A stale handle reads as `undefined` here but throws on the live-handle queries; handle a removed grid defensively.

**In[7]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
removeVoxelGrid(w, g);
console.log(typeof getVoxelGrid(w, g));
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => getVoxelColliders(w, g));
```
**Out[7]=**
```text
undefined
RangeError: voxel grid handle is not live in this world
```

`neighborShifts` is a `Map`, so `JSON.stringify` renders it empty; convert with `Object.fromEntries` to inspect it.

**In[8]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(w, { type: 'static', position: [-2, 0] });
const right = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, left, [[0, 0]], [1, 1]);
const b = addVoxelGrid(w, right, [[0, 0]], [1, 1]);
combineVoxelStates(w, a, b);
const rec = getVoxelGrid(w, a);
console.log(JSON.stringify(rec.neighborShifts));
console.log(JSON.stringify(Object.fromEntries(rec.neighborShifts)));
```
**Out[8]=**
```text
{}
{"2":[2,0]}
```

## See Also

See [`addVoxelGrid`](addVoxelGrid.md) for attaching a grid, [`setVoxels`](setVoxels.md) for occupancy edits, [`setVoxelGridSettings`](setVoxelGridSettings.md) for the shared settings, [`getVoxel`](getVoxel.md) for single-cell occupancy, [`getVoxelColliders`](getVoxelColliders.md) for the live collider handles, [`getParentVoxelGrid`](getParentVoxelGrid.md) and [`getBodyVoxelGrids`](getBodyVoxelGrids.md) for handle mapping, [`combineVoxelStates`](combineVoxelStates.md) for the coupling recorded in `neighbors` and `neighborShifts`, [`removeVoxelGrid`](removeVoxelGrid.md) for removal, and [`VoxelGridRecord`](VoxelGridRecord.md) for the returned type.

[`addVoxelGrid`](addVoxelGrid.md) · [`setVoxels`](setVoxels.md) · [`setVoxelGridSettings`](setVoxelGridSettings.md) · [`getVoxel`](getVoxel.md) · [`getVoxelColliders`](getVoxelColliders.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`combineVoxelStates`](combineVoxelStates.md) · [`removeVoxelGrid`](removeVoxelGrid.md) · [`VoxelGridRecord`](../core-types/VoxelGridRecord.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L213`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L213)

<!-- END GENERATED -->
