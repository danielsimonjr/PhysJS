[PhysJS Reference](../../index.md) / [World](index.md) / setVoxel

# setVoxel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:530`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L530)

**Usage**

```ts
setVoxel(world, id, cell, filled)
```

`setVoxel(world, id, cell, filled)` sets one cell of a live voxel grid and rebuilds the grid's collision representation before the call returns: `filled: true` fills the cell, `filled: false` clears it. The call returns `undefined`; it forwards to [`setVoxels`](setVoxels.md) with a single edit.

## Import

```ts
import { setVoxel } from '@danielsimonjr/physjs';
```

## Details

- `cell` is one index tuple per world axis (2 components in 2-D worlds, 3 in 3-D), in grid-index coordinates. Each component must be a finite signed 32-bit integer (`-2147483648` to `2147483647`); a non-integer or out-of-range component throws `RangeError: voxel indices must be signed 32-bit integers`, and a non-boolean `filled` throws `TypeError: filled must be boolean`.
- The edit is atomic: validation and the collision repack run before any commit, so a rejected call leaves the grids, their colliders and the world checksum exactly as before. An `id` that is not live in `world` (after [`removeVoxelGrid`](removeVoxelGrid.md) or [`removeBody`](removeBody.md)) throws `RangeError: voxel grid handle is not live in this world`.
- Writing the current state is a no-op: filling an already-filled cell or clearing an empty cell skips the republish entirely, so neither the colliders nor the checksum change and no bodies wake.
- Occupancy is repacked into maximal solid boxes, and a surviving box keeps its collider handle when its lower corner is unchanged, so clearing one cell of a row splits the box in place instead of rebuilding every collider. Because indices are sparse, a far cell such as `[1000000000, -1000000000]` occupies no gap colliders.
- On a dynamic body with automatic mass, every accepted edit must keep the compound centre of mass on the body origin, else `RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false`. Balance each single edit, or use [`setVoxels`](setVoxels.md) to apply several edits in one balanced batch; with `contributesMass: false` or an explicit mass the body mass does not change.
- For coupled neighbors ([`combineVoxelStates`](combineVoxelStates.md) lattice links and [`linkVoxelSurfaces`](linkVoxelSurfaces.md) surface links) the repack propagates to the other grid before the call returns. A cell that would overlap the other grid throws `RangeError: coupled voxel grids must not overlap` for lattice links and `RangeError: linked voxel surfaces must not overlap` for surface links.
- Editing occupancy wakes dynamic bodies near the changed cells and retires their cached contact impulses and manifolds: the next step fires `contactBegin` after a fill and `contactEnd` after a clear. Filled cells contribute `density * voxelSize.x * voxelSize.y * (voxelSize.z)` kg of mass each in automatic-mass bodies.
- Companions: [`addVoxelGrid`](addVoxelGrid.md) creates the grid, [`getVoxel`](getVoxel.md) reads one cell by binary search, [`getVoxelGrid`](getVoxelGrid.md) returns the sparse occupancy copy, [`getVoxelColliders`](getVoxelColliders.md) lists the packed colliders, and [`setVoxelGridSettings`](setVoxelGridSettings.md) changes shared material and filtering settings.

### TypeScript signatures

```ts
function setVoxel(world: World, id: VoxelGridHandle, cell: NumericInput, filled: boolean): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addVoxelGrid, checksum, combineVoxelStates, createWorld, drainEvents, getCollider, getMass, getVoxel, getVoxelColliders, getVoxelGrid, isSleeping, linkVoxelSurfaces, removeVoxelGrid, setVoxel, setVoxels, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Clear one cell of a row: the packed solid splits into two boxes and the left box keeps its collider handle because its lower corner unchanged.

**In[1]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'static' });
const id = addVoxelGrid(w, body, [[0, 0], [1, 0], [2, 0]], [1, 1]);
const before = getVoxelColliders(w, id);
console.log(before.length);
setVoxel(w, id, [1, 0], false);
const after = getVoxelColliders(w, id);
console.log(after.length, after.includes(before[0]), getVoxel(w, id, [0, 0]), getVoxel(w, id, [1, 0]), getVoxel(w, id, [2, 0]));
```
**Out[1]=**
```text
1
2 true true false true
```

Fill an isolated far cell: indices are sparse, so no gap colliders are allocated, and repeating the identical call is a no-op.

**In[2]:=**
```ts
const w = createWorld({ dims: 2 });
const id = addVoxelGrid(w, addBody(w, { type: 'static' }), [[0, 0]], [1, 1]);
setVoxel(w, id, [1000000000, -1000000000], true);
const grid = getVoxelGrid(w, id);
console.log(grid.cells.length, getVoxel(w, id, [1000000000, -1000000000]), getVoxel(w, id, [999999999, -1000000000]));
setVoxel(w, id, [1000000000, -1000000000], true);
console.log(getVoxelGrid(w, id).cells.length);
```
**Out[2]=**
```text
2 true false
2
```

### Scope

On a coupled lattice pair the repack propagates to the neighbor grid before the call returns: clearing the boundary cell drops both cross-body adjacency patches, refilling restores them.

**In[3]:=**
```ts
const w = createWorld({ dims: 2 });
const left = addBody(w, { type: 'static', position: [0, 0] });
const right = addBody(w, { type: 'static', position: [1, 0] });
const a = addVoxelGrid(w, left, [[0, 0]], [1, 1]);
const b = addVoxelGrid(w, right, [[0, 0]], [1, 1]);
combineVoxelStates(w, a, b);
const read = (id) => (getCollider(w, getVoxelColliders(w, id)[0]).voxel.adjacent ?? []).length;
console.log(read(a), read(b));
setVoxel(w, a, [0, 0], false);
console.log(getVoxelColliders(w, a).length, read(b));
setVoxel(w, a, [0, 0], true);
console.log(getVoxelColliders(w, a).length, read(b));
```
**Out[3]=**
```text
1 1
0 0
1 1
```

One index component per world axis: 2-D worlds take 2-component cells, 3-D worlds take 3-component cells.

**In[4]:=**
```ts
const filled = (dims) => {
  const w = createWorld({ dims });
  const id = addVoxelGrid(w, addBody(w, { type: 'static' }), [], dims === 2 ? [1, 1] : [1, 1, 1]);
  setVoxel(w, id, [0, 0, 1].slice(0, dims), true);
  return JSON.stringify(getVoxelGrid(w, id).cells);
};
console.log(filled(2), filled(3));
```
**Out[4]=**
```text
[[0,0]] [[0,0,1]]
```

### Properties and Relations

On an automatic-mass dynamic body each single edit must keep the compound centre of mass on the body origin; `setVoxel` throws the imbalance error while `setVoxels` applies a balanced pair.

**In[5]:=**
```ts
const w = createWorld({ dims: 2 });
const b = addBody(w, { type: 'dynamic' });
const id = addVoxelGrid(w, b, [[0, 0]], [1, 1], { origin: [-0.5, -0.5], density: 2 });
console.log(getMass(w, b));
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => setVoxel(w, id, [-1, 0], true));
setVoxels(w, id, [{ cell: [-1, 0], filled: true }, { cell: [1, 0], filled: true }]);
console.log(getMass(w, b));
setVoxels(w, id, [{ cell: [-1, 0], filled: false }, { cell: [1, 0], filled: false }]);
console.log(getMass(w, b));
```
**Out[5]=**
```text
2
RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false
6
2
```

Editing occupancy wakes contact bodies and retires cached contact state: the fill wakes the sleeper and the next step opens the contact, the clear closes it.

**In[6]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, -10], solver: { recycleContacts: true } });
const plane = addVoxelGrid(w, addBody(w, { type: 'static' }), [], [1, 1], { contactSkin: 0.05 });
const body = addBody(w, { type: 'dynamic', position: [0.5, 0.3] });
addCollider(w, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
sleepBody(w, body);
setVoxel(w, plane, [0, -1], true);
console.log(isSleeping(w, body));
step(w, 0.01);
const begin = drainEvents(w).map((e) => e.type);
console.log(w.solver.cache.size, w.solver.manifolds?.size ?? 0, begin.includes('contactBegin'));
sleepBody(w, body);
setVoxel(w, plane, [0, -1], false);
console.log(isSleeping(w, body));
step(w, 0.01);
const end = drainEvents(w).map((e) => e.type);
console.log(w.solver.cache.size, w.solver.manifolds?.size ?? 0, end.includes('contactEnd'));
```
**Out[6]=**
```text
false
1 1 true
false
0 0 true
```

### Possible Issues

Cell indices must be signed 32-bit integers, `filled` must be boolean, the handle must be live, and every rejection leaves the checksum unchanged.

**In[7]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'static' });
const id = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const gone = addVoxelGrid(w, addBody(w, { type: 'static' }), [[5, 5]], [1, 1]);
removeVoxelGrid(w, gone);
const saved = checksum(w);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => setVoxel(w, id, [1.2, 0], true));
attempt(() => setVoxel(w, id, [2 ** 31, 0], true));
attempt(() => setVoxel(w, id, [3, 0], 1));
attempt(() => setVoxel(w, gone, [5, 5], true));
console.log(checksum(w) === saved);
```
**Out[7]=**
```text
RangeError: voxel indices must be signed 32-bit integers
RangeError: voxel indices must be signed 32-bit integers
TypeError: filled must be boolean
RangeError: voxel grid handle is not live in this world
true
```

A cell that would overlap a coupled grid is rejected atomically: `coupled voxel grids must not overlap` for lattice links, `linked voxel surfaces must not overlap` for surface links.

**In[8]:=**
```ts
const w = createWorld({ dims: 2 });
const left = addBody(w, { type: 'static', position: [0, 0] });
const right = addBody(w, { type: 'static', position: [1, 0] });
const a = addVoxelGrid(w, left, [[0, 0]], [1, 1]);
const b = addVoxelGrid(w, right, [[0, 0]], [1, 1]);
combineVoxelStates(w, a, b);
const c = addVoxelGrid(w, left, [[0, 0]], [1, 1], { origin: [0, 2] });
const d = addVoxelGrid(w, right, [[0, 0]], [1, 1], { origin: [0, 2] });
linkVoxelSurfaces(w, c, d);
const saved = checksum(w);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => setVoxel(w, a, [1, 0], true));
attempt(() => setVoxel(w, c, [1, 0], true));
console.log(checksum(w) === saved);
console.log(JSON.stringify([getVoxelColliders(w, a).length, getVoxelColliders(w, c).length, getVoxelColliders(w, d).length]));
```
**Out[8]=**
```text
RangeError: coupled voxel grids must not overlap
RangeError: linked voxel surfaces must not overlap
true
[1,1,1]
```

## See Also

See [`setVoxels`](setVoxels.md) for atomic multi-cell batches, [`addVoxelGrid`](addVoxelGrid.md) for creating grids, [`getVoxel`](getVoxel.md) and [`getVoxelGrid`](getVoxelGrid.md) for reading occupancy, [`getVoxelColliders`](getVoxelColliders.md) for the packed colliders, [`combineVoxelStates`](combineVoxelStates.md) and [`linkVoxelSurfaces`](linkVoxelSurfaces.md) for neighbor coupling, and [`setVoxelGridSettings`](setVoxelGridSettings.md) for shared settings.

[`setVoxels`](setVoxels.md) · [`addVoxelGrid`](addVoxelGrid.md) · [`getVoxel`](getVoxel.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`getVoxelColliders`](getVoxelColliders.md) · [`combineVoxelStates`](combineVoxelStates.md) · [`linkVoxelSurfaces`](linkVoxelSurfaces.md) · [`setVoxelGridSettings`](setVoxelGridSettings.md) · [`removeVoxelGrid`](removeVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L530`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L530)

<!-- END GENERATED -->
