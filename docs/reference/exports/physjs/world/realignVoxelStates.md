[PhysJS Reference](../../index.md) / [World](index.md) / realignVoxelStates

# realignVoxelStates

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:619`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L619)

**Usage**

```ts
realignVoxelStates(world, a, b)
```

`realignVoxelStates(world, a, b)` adopts the current relative origin offset of two lattice-linked voxel grids on distinct bodies as their stored offset in `neighborShifts`, republishing the coupling so later occupancy edits and seam records follow the moved offset. The call returns `undefined`; it returns silently without republishing when the current offset already matches the stored one.

## Import

```ts
import { realignVoxelStates } from '@danielsimonjr/physjs';
```

## Details

- Both handles must be live in `world` (`RangeError: voxel grid handle is not live in this world`) and the pair must currently be lattice-linked: each record must hold a stored offset for the other in `neighborShifts`, which only [`combineVoxelStates`](combineVoxelStates.md) creates for grids on distinct bodies. Same-body joins, surface links from [`linkVoxelSurfaces`](linkVoxelSurfaces.md), unlinked pairs, and pairs after [`separateVoxelStates`](separateVoxelStates.md) hold no stored offsets, so the call throws `RangeError: expected linked grids on distinct bodies`.
- The new offset is recomputed from the current origin poses through the same validation as combining: both grids must share one exact `voxelSize` per axis (`RangeError: neighboring voxel grids must share a voxel size`), one interaction set (`RangeError: neighboring voxels require matching interaction settings`), parallel origin frames (`RangeError: voxel body axes must be aligned`), and a whole-cell current offset (`RangeError: voxel origins must differ by whole cells`). There is no `shift` argument to override the computed offset.
- When the current offset equals the stored one, the call returns before any publish: no repack, no collider churn, no [`checksum`](checksum.md) change.
- Otherwise both records are republished with the reciprocal offsets kept anti-symmetric: `a` maps `b` to the current shift and `b` maps `a` to the componentwise negation. The repack revalidates the coupling at the adopted offset, and a surviving packed box keeps its collider handle, so an offset change with unchanged occupancy leaves [`getVoxelColliders`](getVoxelColliders.md) identical while future edits align to the new offset.
- The repack recomputes the per-box seam records at the adopted offset. A face shared with a neighbor on the SAME body is stored as a `hidden` patch on the collider; a face shared with the distinct-body counterpart is stored instead as a cross-body entry in the collider's `adjacent` list (the counterpart body, its world offset, its collider handle and the patch rectangle). `voxel.hidden` therefore stays empty for a cross-body coupling.
- Validation and the repack run before any commit, so a rejected call leaves both grids, their colliders and all world checksums untouched: if the current offset makes the coupled cells overlap, the repack throws `RangeError: coupled voxel grids must not overlap`. Because occupancy edits validate against the stored offset, a grid edited while its body was away from the rest offset can be rejected here.
- Companions: [`combineVoxelStates`](combineVoxelStates.md) establishes the link and the stored offset, [`separateVoxelStates`](separateVoxelStates.md) removes it, [`setVoxel`](setVoxel.md) and [`setVoxels`](setVoxels.md) edit occupancy through the coupling, and [`getVoxelGrid`](getVoxelGrid.md) reads `neighbors` and `neighborShifts`.

### TypeScript signatures

```ts
function realignVoxelStates(world: World, a: VoxelGridHandle, b: VoxelGridHandle): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addVoxelGrid, checksum, combineVoxelStates, createWorld, getCollider, getVoxelColliders, getVoxelGrid, linkVoxelSurfaces, realignVoxelStates, removeVoxelGrid, separateVoxelStates, setPosition, setVoxel } from '@danielsimonjr/physjs';
```

### Basic Examples

Move one body and adopt the new offset: the stored shifts update reciprocally and anti-symmetrically while the collider handles survive unchanged.

**In[1]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [1, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
combineVoxelStates(w, a, b);
console.log(JSON.stringify(getVoxelGrid(w, a).neighborShifts.get(b)));
setPosition(w, left, [-4, 0, 0]);
const handles = getVoxelColliders(w, a).join(',');
realignVoxelStates(w, a, b);
const A = getVoxelGrid(w, a), B = getVoxelGrid(w, b);
console.log(JSON.stringify([A.neighborShifts.get(b), B.neighborShifts.get(a)]));
console.log(getVoxelColliders(w, a).join(',') === handles);
```
**Out[1]=**
```text
[2,0,0]
[[5,0,0],[-5,0,0]]
true
```

Every world axis adopts the moved offset componentwise; here both x and y of a 2-D pair change.

**In[2]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(w, { type: 'static', position: [-1, -2] });
const right = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, left, [[0, 0]], [1, 1]);
const b = addVoxelGrid(w, right, [[0, 0]], [1, 1]);
combineVoxelStates(w, a, b);
setPosition(w, left, [-2, -5]);
realignVoxelStates(w, a, b);
console.log(JSON.stringify(getVoxelGrid(w, a).neighborShifts.get(b)));
```
**Out[2]=**
```text
[2,5]
```

### Scope

Only lattice links on distinct bodies qualify: an unlinked pair, a same-body join and a surface link hold no stored offsets, while a stale handle fails liveness first.

**In[3]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
const a = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [1, 0, 0] });
attempt(() => realignVoxelStates(w, a, b));
combineVoxelStates(w, a, b);
attempt(() => realignVoxelStates(w, a, b));
const c = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [5, 0, 0] });
linkVoxelSurfaces(w, b, c);
attempt(() => realignVoxelStates(w, b, c));
removeVoxelGrid(w, c);
attempt(() => realignVoxelStates(w, b, c));
```
**Out[3]=**
```text
RangeError: expected linked grids on distinct bodies
RangeError: expected linked grids on distinct bodies
RangeError: expected linked grids on distinct bodies
RangeError: voxel grid handle is not live in this world
```

### Properties and Relations

After adoption, occupancy edits validate against the new offset: the occupied cell adjacent to the neighbor's cell is accepted, and the same edit one cell further overlaps and throws. The `hidden` probe stays 0 both times because the coupled grid is on another body; a cross-body seam face is recorded in the collider's `adjacent` list, not in `hidden`.

**In[4]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-3, 0, 0] });
const right = addBody(w, { type: 'static', position: [1, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
combineVoxelStates(w, a, b);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
const patches = () => getCollider(w, getVoxelColliders(w, a)[0]).voxel.hidden.length;
console.log(patches());
setPosition(w, left, [-1, 0, 0]);
realignVoxelStates(w, a, b);
setVoxel(w, a, [1, 0, 0], true);
console.log(patches());
attempt(() => setVoxel(w, a, [2, 0, 0], true));
```
**Out[4]=**
```text
0
0
RangeError: coupled voxel grids must not overlap
```

With the bodies at the rest offset the current offset already matches, so the call is a silent no-op with no checksum change; separating the pair removes the stored offsets on both sides.

**In[5]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [1, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
combineVoxelStates(w, a, b);
const before = checksum(w);
realignVoxelStates(w, a, b);
console.log(checksum(w) === before);
separateVoxelStates(w, a, b);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => realignVoxelStates(w, a, b));
const A = getVoxelGrid(w, a);
console.log(JSON.stringify([A.neighborShifts === undefined]));
```
**Out[5]=**
```text
true
RangeError: expected linked grids on distinct bodies
[true]
```

### Possible Issues

A current offset that is not whole cells, or one that makes the coupled cells overlap, throws before any commit and leaves both records untouched.

**In[6]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-2, 0, 0] });
const right = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
combineVoxelStates(w, a, b);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
setPosition(w, left, [-1.00001, 0, 0]);
attempt(() => realignVoxelStates(w, a, b));
console.log(JSON.stringify(getVoxelGrid(w, a).neighborShifts.get(b)));
setPosition(w, left, [0, 0, 0]);
const mark = checksum(w);
attempt(() => realignVoxelStates(w, a, b));
console.log(checksum(w) === mark, JSON.stringify(getVoxelGrid(w, a).neighborShifts.get(b)));
```
**Out[6]=**
```text
RangeError: voxel origins must differ by whole cells
[2,0,0]
RangeError: coupled voxel grids must not overlap
true [2,0,0]
```

## See Also

See [`combineVoxelStates`](combineVoxelStates.md) for establishing the link and stored offset, [`separateVoxelStates`](separateVoxelStates.md) for removing it, [`linkVoxelSurfaces`](linkVoxelSurfaces.md) for face-seam coupling, [`setVoxel`](setVoxel.md) and [`setVoxels`](setVoxels.md) for occupancy edits through the coupling, and [`getVoxelGrid`](getVoxelGrid.md) for the neighbor records.

[`combineVoxelStates`](combineVoxelStates.md) · [`separateVoxelStates`](separateVoxelStates.md) · [`linkVoxelSurfaces`](linkVoxelSurfaces.md) · [`setVoxel`](setVoxel.md) · [`setVoxels`](setVoxels.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`getVoxelColliders`](getVoxelColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L619`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L619)

<!-- END GENERATED -->
