[PhysJS Reference](../../index.md) / [World](index.md) / removeVoxelGrid

# removeVoxelGrid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:673`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L673)

**Usage**

```ts
removeVoxelGrid(world, id)
```

`removeVoxelGrid(world, id)` deletes the voxel grid minted by `addVoxelGrid`, retires every collider the grid packed, and detaches its coupled neighbors in one atomic pass; the call returns `void`.

## Import

```ts
import { removeVoxelGrid } from '@danielsimonjr/physjs';
```

## Details

- `id` is a `VoxelGridHandle`; the first grid added to a fresh world is `1` and each call to `addVoxelGrid`, not each cell, mints one handle. The handle must still be live in this `world`: a second removal, a value from another world, or a never-minted number all throw `RangeError: voxel grid handle is not live in this world`, and nothing changes.
- Removal deletes the grid record and every collider the grid's packed boxes owned. Afterwards `getVoxelGrid` returns `undefined`, `getVoxelColliders` and `getVoxel` reject the stale grid id with `RangeError: voxel grid handle is not live in this world`, and `getCollider` and `getParentVoxelGrid` return `undefined` for the retired colliders.
- Handles are retired, not reused: the voxel store counter and the collider counter only advance, so a later `addVoxelGrid` mints a fresh grid id and fresh collider handles.
- The publish is atomic: the grid's deletion and the detachments of its neighbors commit together. A surviving neighbor keeps its own collider handles because repacking reproduces the same packed boxes from unchanged cells; if losing the neighbor changes hidden-face patches, the survivor's collider is rewritten in place under the same handle.
- Each neighbor loses `id` from its `neighbors`, `surfaceNeighbors` and `neighborShifts` maps, so lattice links, surface links and cross-body shift caches all clear on both sides; `getVoxelGrid(neighbor).neighbors` no longer lists the removed grid and `getBodyVoxelGrids(neighbor's body)` drops it.
- Removal shares the collider commit path, so the owner body's mass is re-aggregated as in `removeColliders`: masses use densities in kg/m^2 per cell in a 2-D world and kg/m^3 per cell in a 3-D world, a dynamic body that keeps no mass-bearing part returns to its initial `Infinity`, and if the body still holds other parts the remainder is re-checked - an off-origin remainder throws `RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false` and the grid survives unchanged.
- Static and kinematic body owners skip the mass work entirely; their grids remove without any aggregation.
- In a physics scenario the asset binding goes stale: `getScenarioVoxelGrid` rejects the scene id and `snapshotScenario` refuses to serialize the instance until the scene is reloaded.
- Companions: `addVoxelGrid` attaches the grid, `setVoxel`/`setVoxels` edit occupancy in place, `removeBody` uses the internal `detachVoxelNeighbors` variant to repair external neighbors before the body disappears, and `removeCollider` on one of the grid's packed colliders is refused - the grid is the unit of removal.

### TypeScript signatures

```ts
function removeVoxelGrid(world: World, id: VoxelGridHandle): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addVoxelGrid, combineVoxelStates, createWorld, getBodyVoxelGrids, getCollider, getMass, getParentVoxelGrid, getVoxel, getVoxelColliders, getVoxelGrid, removeCollider, removeVoxelGrid } from '@danielsimonjr/physjs';
```

### Basic Examples

Remove a two-cell grid: the record, its packed collider and its parent link all disappear.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const grid = addVoxelGrid(world, body, [[0, 0], [1, 0]], [1, 1]);
const c = getVoxelColliders(world, grid)[0];
console.log(String(getVoxelGrid(world, grid) !== undefined) + ' ' + String(getCollider(world, c) !== undefined));
removeVoxelGrid(world, grid);
console.log(String(getVoxelGrid(world, grid)) + ' ' + String(getCollider(world, c)) + ' ' + String(getParentVoxelGrid(world, c)));
```
**Out[1]=**
```text
true true
undefined undefined undefined
```

A dynamic body loses its last mass-bearing part, so the aggregate mass returns to the initial Infinity.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const grid = addVoxelGrid(world, body, [[-1, -1], [0, -1], [-1, 0], [0, 0]], [1, 1]);
console.log(String(getMass(world, body)));
removeVoxelGrid(world, grid);
console.log(String(getMass(world, body)));
```
**Out[2]=**
```text
4
Infinity
```

### Scope

A handle is live in one world only: the same numeric value in a second world rejects, and the source grid is untouched.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const other = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const grid = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
try {
  removeVoxelGrid(other, grid);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(String(getVoxelGrid(world, grid) !== undefined));
```
**Out[3]=**
```text
RangeError: voxel grid handle is not live in this world
true
```

Coupled neighbors clear in the same pass: the surviving grid loses the link but keeps its own occupancy and colliders.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, body, [[0, 0]], [1, 1], { origin: [-1, 0] });
const b = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
combineVoxelStates(world, a, b);
console.log(JSON.stringify(getVoxelGrid(world, a).neighbors));
removeVoxelGrid(world, b);
console.log(String(getVoxelGrid(world, b)) + ' ' + JSON.stringify(getVoxelGrid(world, a).neighbors) + ' ' + String(getVoxel(world, a, [0, 0])));
```
**Out[4]=**
```text
[2]
undefined [] true
```

### Properties and Relations

A packed collider is not removable on its own; only the whole grid goes.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const grid = addVoxelGrid(world, body, [[0, 0], [1, 0]], [1, 1]);
const c = getVoxelColliders(world, grid)[0];
try {
  removeCollider(world, c);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
removeVoxelGrid(world, grid);
console.log(String(getVoxelGrid(world, grid)) + ' ' + String(getCollider(world, c)));
```
**Out[5]=**
```text
RangeError: edit the parent voxel grid instead of its packed collider
undefined undefined
```

Sibling grids on the same body survive with their handles, and each grid handle mints once in order.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, body, [[0, 0]], [1, 1], { origin: [-2, 0] });
const b = addVoxelGrid(world, body, [[0, 0]], [1, 1], { origin: [2, 0] });
console.log(JSON.stringify(getBodyVoxelGrids(world, body)));
removeVoxelGrid(world, a);
console.log(JSON.stringify(getBodyVoxelGrids(world, body)) + ' ' + String(getVoxel(world, b, [0, 0])));
```
**Out[6]=**
```text
[1,2]
[2] true
```

### Possible Issues

Removal is not idempotent: a stale grid id and a never-minted number both reject as not live.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const grid = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
removeVoxelGrid(world, grid);
for (const attempt of [grid, 7]) {
  try {
    removeVoxelGrid(world, attempt);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
}
```
**Out[7]=**
```text
RangeError: voxel grid handle is not live in this world
RangeError: voxel grid handle is not live in this world
```

Every read API backed by the live grid rejects after removal, so the removed grid cannot be queried by accident.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const grid = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
removeVoxelGrid(world, grid);
console.log(String(getVoxelGrid(world, grid)));
try {
  getVoxelColliders(world, grid);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  getVoxel(world, grid, [0, 0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
undefined
RangeError: voxel grid handle is not live in this world
RangeError: voxel grid handle is not live in this world
```

## See Also

See [`addVoxelGrid`](addVoxelGrid.md) for the matching attach, [`setVoxel`](setVoxel.md) and [`setVoxels`](setVoxels.md) for editing occupancy without a rebuild, [`getVoxelGrid`](getVoxelGrid.md) and [`getVoxelColliders`](getVoxelColliders.md) for reading a live grid back, and [`removeBody`](removeBody.md) for the body-level teardown that repairs external neighbors first.

[`addVoxelGrid`](addVoxelGrid.md) · [`setVoxel`](setVoxel.md) · [`setVoxels`](setVoxels.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`getVoxelColliders`](getVoxelColliders.md) · [`removeBody`](removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L673`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L673)

<!-- END GENERATED -->
