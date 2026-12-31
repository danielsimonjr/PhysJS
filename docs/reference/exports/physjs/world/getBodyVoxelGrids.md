[PhysJS Reference](../../index.md) / [World](index.md) / getBodyVoxelGrids

# getBodyVoxelGrids

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:232`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L232)

**Usage**

```ts
getBodyVoxelGrids(world, body)
```

`getBodyVoxelGrids(world, body)` returns the handles of every voxel grid attached to `body`, in ascending creation order, or `[]` when the body owns no grid; a stale or foreign `body` handle throws.

## Import

```ts
import { getBodyVoxelGrids } from '@danielsimonjr/physjs';
```

## Details

- The list is scanned from the world's voxel-grid store, so ownership is exactly what `addVoxelGrid` recorded: it is fixed at attach time and never changes. Grids coupled through `combineVoxelStates` or `linkVoxelSurfaces` are listed only if their owner is `body`, so two grids coupled across different bodies appear on their own owners' lists only.
- Handles come back in ascending creation order and stay in that order across occupancy edits (`setVoxel`, `setVoxels`), settings changes (`setVoxelGridSettings`) and repacks; grid identity is independent of the collider handles a repack may churn. A body with no grid, or a world where no grid exists, gives `[]`.
- `body` is validated before the scan with the same `requireSlot` check every body API uses: a removed body, a handle from a different world, or a number that is not a live handle throws `RangeError: body handle <h> is stale or not from this world`. The check runs even when the world holds no voxel grids at all.
- Body handles and voxel-grid handles come from separate counters (body handles start at 0, grid handles at 1), so a grid handle can numerically equal a body handle; pass a listed id only where a `VoxelGridHandle` is expected (`getVoxelGrid`, `getVoxelColliders`, `getVoxel`, `setVoxels`, `combineVoxelStates`, `removeVoxelGrid`, ...), never where a `BodyHandle` is.
- On a dynamic body, `addVoxelGrid` rejects geometry whose compound centre of mass is not the body origin; the query is unaffected either way, since the listing only ever shows grids that attached cleanly.
- Companions: `addVoxelGrid` attaches a grid to a body, `getVoxelGrid` returns the full record including its `body`, `getParentVoxelGrid` maps one collider back to its owning grid, `getVoxelColliders` lists the colliders of one grid, and `removeVoxelGrid` or the removal of the body drops the grid from the list; a removed grid's handle number is never reused.

### TypeScript signatures

```ts
function getBodyVoxelGrids(world: World, body: BodyHandle): VoxelGridHandle[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addVoxelGrid, createWorld, getBodyVoxelGrids, getParentVoxelGrid, getVoxelColliders, removeBody, removeVoxelGrid, setVoxelGridSettings, setVoxels } from '@danielsimonjr/physjs';
```

### Basic Examples

Each body lists exactly the grids attached to it, in creation order, and no body sees another body's grids.

**In[1]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const floor = addBody(w, { type: 'static' });
const other = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, floor, [[0, 0], [1, 0]], [1, 1]);
const b = addVoxelGrid(w, floor, [[0, 1], [1, 1]], [1, 1]);
const c = addVoxelGrid(w, other, [[0, 0]], [1, 1]);
console.log(JSON.stringify([a, b, c]));
console.log(JSON.stringify([getBodyVoxelGrids(w, floor), getBodyVoxelGrids(w, other)]));
```
**Out[1]=**
```text
[1,2,3]
[[1,2],[3]]
```

Before any grid exists, and for a body that owns none, the result is the empty list.

**In[2]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
console.log(JSON.stringify(getBodyVoxelGrids(w, body)));
const g = addVoxelGrid(w, body, [[0, 0]], [1, 1], { friction: 0.25 });
console.log(JSON.stringify([g, getBodyVoxelGrids(w, body)]));
```
**Out[2]=**
```text
[]
[1,[1]]
```

### Scope

Ownership works the same on a dynamic body as on a static one; the principal-frame centre-of-mass constraint restricts the geometry a dynamic body may accept, not the query.

**In[3]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const dyn = addBody(w, { type: 'dynamic' });
const a = addVoxelGrid(w, dyn, [[0, 0], [1, 0]], [1, 1], { origin: [-1, -0.5] });
const stat = addBody(w, { type: 'static' });
const b = addVoxelGrid(w, stat, [[0, 0]], [1, 1], { origin: [3, 3] });
console.log(JSON.stringify([a, b, getBodyVoxelGrids(w, dyn), getBodyVoxelGrids(w, stat)]));
```
**Out[3]=**
```text
[1,2,[1],[2]]
```

The listing is stable across edits that churn the underlying colliders: occupancy edits can move, mint and retire collider handles without touching the grid handle.

**In[4]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const g = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
console.log(JSON.stringify([getBodyVoxelGrids(w, body), getVoxelColliders(w, g)]));
setVoxels(w, g, [{ cell: [1, 0], filled: true }, { cell: [0, 0], filled: false }]);
console.log(JSON.stringify([getBodyVoxelGrids(w, body), getVoxelColliders(w, g)]));
setVoxelGridSettings(w, g, { friction: 0.3 });
console.log(JSON.stringify(getBodyVoxelGrids(w, body)));
```
**Out[4]=**
```text
[[1],[1]]
[[1],[2]]
[1]
```

### Properties and Relations

A removed grid leaves the list at once and its handle number is never reused; the next grid continues the counter.

**In[5]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, body, [[0, 0]], [1, 1]);
const b = addVoxelGrid(w, body, [[2, 0]], [1, 1]);
console.log(JSON.stringify(getBodyVoxelGrids(w, body)));
removeVoxelGrid(w, a);
console.log(JSON.stringify(getBodyVoxelGrids(w, body)));
const c = addVoxelGrid(w, body, [[4, 0]], [1, 1]);
console.log(JSON.stringify([c, getBodyVoxelGrids(w, body)]));
```
**Out[5]=**
```text
[1,2]
[2]
[3,[2,3]]
```

Every collider of the listed grids maps back to a listed grid through `getParentVoxelGrid`, so the two queries are inverse views of the same store.

**In[6]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const g1 = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const g2 = addVoxelGrid(w, body, [[1, 0, 0]], [1, 1, 1]);
const table = Object.fromEntries(
  getVoxelColliders(w, g1)
    .concat(getVoxelColliders(w, g2))
    .map((h) => [h, getParentVoxelGrid(w, h)])
);
console.log(JSON.stringify([getBodyVoxelGrids(w, body), table]));
```
**Out[6]=**
```text
[[1,2],{"1":1,"2":2}]
```

### Possible Issues

Removed bodies, bodies of another world and numbers that are not live handles all throw, even though the world may hold grids.

**In[7]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const gone = addBody(w, { type: 'static' });
removeBody(w, gone);
const otherW = createWorld({ dims: 2, gravity: [0, 0] });
const foreign = addBody(otherW, { type: 'static' });
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => getBodyVoxelGrids(w, gone));
attempt(() => getBodyVoxelGrids(w, foreign));
attempt(() => getBodyVoxelGrids(w, 99));
console.log(JSON.stringify(getBodyVoxelGrids(w, addBody(w, { type: 'static' }))));
```
**Out[7]=**
```text
RangeError: body handle 0 is stale or not from this world
RangeError: body handle 0 is stale or not from this world
RangeError: body handle 99 is stale or not from this world
[]
```

A rejected `addVoxelGrid` on a principal-frame dynamic body adds nothing, so the listing only ever shows grids that attached cleanly.

**In[8]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'dynamic' });
const ok = addVoxelGrid(w, body, [[0, 0], [1, 0]], [1, 1], { origin: [-1, -0.5] });
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.message);
  }
};
attempt(() => addVoxelGrid(w, body, [[0, 0]], [1, 1]));
attempt(() => addVoxelGrid(w, body, [[0, 0]], [1, 1], { origin: [-2, 0] }));
console.log(JSON.stringify([ok, getBodyVoxelGrids(w, body)]));
```
**Out[8]=**
```text
compound centre of mass must be the body origin; use addColliders or contributesMass: false
compound centre of mass must be the body origin; use addColliders or contributesMass: false
[1,[1]]
```

## See Also

See [`addVoxelGrid`](addVoxelGrid.md) for attaching a grid to a body, [`setVoxels`](setVoxels.md) for occupancy edits, [`getVoxelColliders`](getVoxelColliders.md) and [`getVoxelGrid`](getVoxelGrid.md) for per-grid queries, [`getParentVoxelGrid`](getParentVoxelGrid.md) for the inverse mapping from a collider, and [`removeVoxelGrid`](removeVoxelGrid.md) for removal.

[`addVoxelGrid`](addVoxelGrid.md) · [`setVoxels`](setVoxels.md) · [`getVoxelColliders`](getVoxelColliders.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`removeVoxelGrid`](removeVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L232`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L232)

<!-- END GENERATED -->
