[PhysJS Reference](../../index.md) / [World](index.md) / combineVoxelStates

# combineVoxelStates

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:556`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L556)

**Usage**

```ts
combineVoxelStates(world, a, b, shift?)
```

`combineVoxelStates(world, a, b, shift?)` joins two live voxel grids as lattice neighbors: it validates one shared `voxelSize` and a whole-cell shift, records each grid in the other's `neighbors`, and from then on every occupancy edit in either grid repacks the other grid's collision geometry with the boundary faces hidden. The call returns `undefined`; `shift` is `undefined` or the origin of `b` relative to `a` in integer cells.

## Import

```ts
import { combineVoxelStates } from '@danielsimonjr/physjs';
```

## Details

- After the call each record lists the other handle in its sorted `neighbors` array, and later occupancy edits in either grid update the coupled grid's collision representation before the edit returns, so the coupling propagates in both directions. Faces the two grids share at the rest offset are hidden from contact generation: as static occlusion patches for two grids on one body, and as body-local `adjacent` patches that follow the other body's pose for grids on distinct bodies.
- `shift` is the origin of `b` relative to `a` in integer cells. When omitted it is inferred: for grids on distinct bodies the offset comes from the current origin poses (`b.position - a.position + origin[b] - origin[a]`, divided by `voxelSize` componentwise); for two grids on one body it comes from the grid `origin` offsets alone. Passing a `shift` that disagrees with the computed one throws `RangeError: voxel shift does not match origins`.
- Grids on distinct bodies also require their origin poses to stay parallel (the origin rotation matrices must agree to within `64 * Number.EPSILON` per entry, so opposite quaternion signs compare equal), else `RangeError: voxel body axes must be aligned`; two grids on one body skip the pose check. The function works in 2-D and 3-D worlds alike, with one `shift` component per world axis.
- Both handles must be live in `world` (`RangeError: voxel grid handle is not live in this world`) and must differ (`RangeError: a voxel grid cannot be its own neighbor`). Both grids must share one exact `voxelSize` per axis (`RangeError: neighboring voxel grids must share a voxel size`) and one interaction set: `enabled`, `sensor`, `activeCollisionTypes`, `contactSkin` (default 0), and the membership and filter words of `collisionGroups` and `solverGroups` (each default 0xffffffff). Materials and `density` are per grid, so they may differ; a settings mismatch throws `RangeError: neighboring voxels require matching interaction settings`.
- The lattice alignment is exact: each component of `(b.position - a.position + origin[b] - origin[a]) / voxelSize` must match its nearest safe integer within a tolerance of `min(1e-6, 32 * Number.EPSILON * max(1, |delta|, scale / voxelSize))` (with `scale` the largest absolute position component of either origin pose), else `RangeError: voxel origins must differ by whole cells`.
- Order of checks: identical handles, liveness, then any existing surface link (a pair joined by [`linkVoxelSurfaces`](linkVoxelSurfaces.md) throws `RangeError: separate voxel surfaces before combining lattices`; separate it with [`separateVoxelStates`](separateVoxelStates.md) first), then `voxelSize` and interaction settings, then pose alignment and the whole-cell offset, then the explicit `shift`. When the pair is already lattice neighbors, the stored offset from `neighborShifts` is reused and the call returns silently without republishing.
- Cross-body links store the reciprocal offsets in `neighborShifts`: `a` maps `b` to `shift` and `b` maps `a` to the componentwise negation; a same-body link stores no offsets. Repositioning a body later does not move the stored offsets: [`realignVoxelStates`](realignVoxelStates.md) adopts the current offset for future occupancy edits and cached patches, [`separateVoxelStates`](separateVoxelStates.md) re-exposes the boundary faces and drops the link, and [`removeVoxelGrid`](removeVoxelGrid.md) repairs the external neighbors of a removed grid automatically.
- Coupled cells must not overlap: the repack validates every cell of each grid against the other's packed boxes at the rest offset, and an overlap throws `RangeError: coupled voxel grids must not overlap`. Validation and the repack run before any commit, so a rejected call leaves both grids, their colliders and the world checksums untouched.
- Companions: [`addVoxelGrid`](addVoxelGrid.md) creates the grids, [`linkVoxelSurfaces`](linkVoxelSurfaces.md) instead joins grids whose touching faces share only a positive-area portion (cell sizes, tangential offsets and local axes may differ) and keeps the seam faces live, [`setVoxel`](setVoxel.md) and [`setVoxels`](setVoxels.md) edit occupancy through the coupling, and [`getVoxelGrid`](getVoxelGrid.md) shows `neighbors` and `neighborShifts`.

### TypeScript signatures

```ts
function combineVoxelStates(world: World, a: VoxelGridHandle, b: VoxelGridHandle, shift?: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addVoxelGrid, checksum, combineVoxelStates, createWorld, getCollider, getVoxelColliders, getVoxelGrid, linkVoxelSurfaces, realignVoxelStates, removeVoxelGrid, separateVoxelStates, setPosition, setRotation, setVoxelGridSettings } from '@danielsimonjr/physjs';
```

### Basic Examples

Join two grids across an explicit 3-cell shift and inspect the reciprocal neighbor links.

**In[1]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-2, 0, 0] });
const right = addBody(w, { type: 'static', position: [1, 0, 0] });
const a = addVoxelGrid(w, left, [[0, -1, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, -1, 0]], [1, 1, 1]);
combineVoxelStates(w, a, b, [3, 0, 0]);
console.log(JSON.stringify([getVoxelGrid(w, a).neighbors, getVoxelGrid(w, b).neighbors]));
```
**Out[1]=**
```text
[[2],[1]]
```

With no `shift` the offset is inferred from the body poses: `a` stores `b`'s offset and `b` stores the negation in `neighborShifts`.

**In[2]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [1, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
combineVoxelStates(w, a, b);
const A = getVoxelGrid(w, a), B = getVoxelGrid(w, b);
console.log(JSON.stringify({ aStore: A.neighborShifts.get(b), bStore: B.neighborShifts.get(a) }));
```
**Out[2]=**
```text
{"aStore":[2,0,0],"bStore":[-2,0,0]}
```

### Scope

Two grids on one body join through their grid `origin` offsets alone, with no pose check and no stored offsets.

**In[3]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [1, 0, 0] });
combineVoxelStates(w, a, b);
const A = getVoxelGrid(w, a);
console.log(JSON.stringify({ neighbors: A.neighbors, shifts: [...(A.neighborShifts ?? [])] }));
```
**Out[3]=**
```text
{"neighbors":[2],"shifts":[]}
```

Joining couplets hides the interior face: the shared face of two face-adjacent cells becomes one occlusion patch on `a`'s collider.

**In[4]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [1, 0, 0] });
const face = () => getCollider(w, getVoxelColliders(w, a)[0]).voxel.hidden.length;
console.log(face());
combineVoxelStates(w, a, b);
console.log(getVoxelColliders(w, a).length, face());
```
**Out[4]=**
```text
0
1 1
```

### Properties and Relations

Re-joining an already linked pair is a silent no-op, while `separateVoxelStates` removes the link and the stored offsets in both records.

**In[5]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [1, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
combineVoxelStates(w, a, b);
combineVoxelStates(w, a, b);
console.log(JSON.stringify(getVoxelGrid(w, a).neighbors));
separateVoxelStates(w, a, b);
const A = getVoxelGrid(w, a);
console.log(JSON.stringify([A.neighbors, A.neighborShifts === undefined]));
```
**Out[5]=**
```text
[2]
[[],true]
```

Moving a body does not move the stored offset; `realignVoxelStates` adopts the current offset for future occupancy edits and cached patches.

**In[6]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [1, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
combineVoxelStates(w, a, b);
console.log(JSON.stringify(getVoxelGrid(w, a).neighborShifts.get(b)));
setPosition(w, left, [-4, 0, 0]);
console.log(JSON.stringify(getVoxelGrid(w, a).neighborShifts.get(b)));
realignVoxelStates(w, a, b);
console.log(JSON.stringify(getVoxelGrid(w, a).neighborShifts.get(b)));
```
**Out[6]=**
```text
[2,0,0]
[2,0,0]
[5,0,0]
```

### Possible Issues

Every precondition throws with a distinct `RangeError` before any commit: same handles, wrong `shift`, different cell sizes, non-lattice offsets, misaligned body axes, a stale handle, and mismatched interaction settings.

**In[7]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const other = addBody(w, { type: 'static', position: [1, 0, 0] });
const misaligned = addBody(w, { type: 'static', position: [0.5, 0, 0] });
const a = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, other, [[0, 0, 0]], [1, 1, 1]);
const c = addVoxelGrid(w, other, [[0, 0, 0]], [2, 1, 1]);
const d = addVoxelGrid(w, misaligned, [[0, 0, 0]], [1, 1, 1]);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => combineVoxelStates(w, a, a));
attempt(() => combineVoxelStates(w, a, b, [5, 0, 0]));
attempt(() => combineVoxelStates(w, a, c));
attempt(() => combineVoxelStates(w, a, d));
setRotation(w, misaligned, [Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
attempt(() => combineVoxelStates(w, a, d));
const temp = addVoxelGrid(w, other, [[0, 0, 0]], [1, 1, 1]);
removeVoxelGrid(w, temp);
attempt(() => combineVoxelStates(w, a, temp));
setVoxelGridSettings(w, b, { sensor: true });
attempt(() => combineVoxelStates(w, a, b));
console.log(JSON.stringify(getVoxelGrid(w, a).neighbors));
```
**Out[7]=**
```text
RangeError: a voxel grid cannot be its own neighbor
RangeError: voxel shift does not match origins
RangeError: neighboring voxel grids must share a voxel size
RangeError: voxel origins must differ by whole cells
RangeError: voxel body axes must be aligned
RangeError: voxel grid handle is not live in this world
RangeError: neighboring voxels require matching interaction settings
[]
```

Coupled cells must not overlap and surface-linked pairs must be separated first; a rejected call changes no checksum.

**In[8]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const coplanar = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [0, 0, 0] });
const faceGrid = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [1, 0, 0] });
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
const before = checksum(w);
attempt(() => combineVoxelStates(w, a, coplanar));
console.log(checksum(w) === before);
linkVoxelSurfaces(w, a, faceGrid);
attempt(() => combineVoxelStates(w, a, faceGrid));
console.log(JSON.stringify(getVoxelGrid(w, a).neighbors));
```
**Out[8]=**
```text
RangeError: coupled voxel grids must not overlap
true
RangeError: separate voxel surfaces before combining lattices
[3]
```

## See Also

See [`addVoxelGrid`](addVoxelGrid.md) for creating grids, [`linkVoxelSurfaces`](linkVoxelSurfaces.md) for face-seam coupling, [`separateVoxelStates`](separateVoxelStates.md) and [`realignVoxelStates`](realignVoxelStates.md) for maintaining the link, [`setVoxel`](setVoxel.md) and [`setVoxels`](setVoxels.md) for occupancy edits through the coupling, [`removeVoxelGrid`](removeVoxelGrid.md) for removal, and [`getVoxelGrid`](getVoxelGrid.md) for the neighbor records.

[`addVoxelGrid`](addVoxelGrid.md) · [`linkVoxelSurfaces`](linkVoxelSurfaces.md) · [`separateVoxelStates`](separateVoxelStates.md) · [`realignVoxelStates`](realignVoxelStates.md) · [`setVoxel`](setVoxel.md) · [`setVoxels`](setVoxels.md) · [`removeVoxelGrid`](removeVoxelGrid.md) · [`getVoxelGrid`](getVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L556`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L556)

<!-- END GENERATED -->
