[PhysJS Reference](../../index.md) / [World](index.md) / linkVoxelSurfaces

# linkVoxelSurfaces

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:594`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L594)

**Usage**

```ts
linkVoxelSurfaces(world, a, b)
```

`linkVoxelSurfaces(world, a, b)` links two live voxel grids as surface neighbors across a touching-face seam: it records each grid in the other's sorted `neighbors` and `surfaceNeighbors` arrays and repacks both sides with the seam faces left exposed. Cell sizes, tangential offsets and local axes may differ; the call returns `undefined`.

## Import

```ts
import { linkVoxelSurfaces } from '@danielsimonjr/physjs';
```

## Details

- The link is bidirectional and symmetric: each record lists the other handle in its numerically sorted `neighbors` and `surfaceNeighbors` arrays ([getVoxelGrid](getVoxelGrid.md) shows both). No offsets are stored: surface links never write `neighborShifts`, so [realignVoxelStates](realignVoxelStates.md), a lattice-only operation, throws `RangeError: expected linked grids on distinct bodies` on a surface pair.
- Unlike lattice coupling, the faces that touch across the seam stay exposed: no occlusion patches are generated for the peer, so the peer's boundary face still contributes its external normal, even at a zero-area edge touch. A moving body crosses a fractional seam without a step, like one continuous floor built from two independent chunks.
- Every occupancy edit, settings change or pose edit republishes both sides. Cached impulses retire on both sides even when a packed box keeps exactly the same bounds, and each box of a surface-linked grid carries an `adjacent` marker that bypasses manifold recycling, because a box with no contact at the rest offset may cover a face after a linked chunk moves.
- The pair may share any geometry: no shared `voxelSize`, no whole-cell origin shift and no parallel body axes are required, and the grids may sit on the same body or on distinct bodies. One grid can also hold a surface link to one neighbor and a lattice link to another at the same time, but one pair is joined at most one way: [combineVoxelStates](combineVoxelStates.md) rejects a surface pair with `RangeError: separate voxel surfaces before combining lattices`.
- Check order: `a === b` throws `RangeError: a voxel grid cannot be its own neighbor`, then liveness throws `RangeError: voxel grid handle is not live in this world`, then an existing surface link returns silently (an idempotent no-op, with the same result for swapped arguments), then an existing lattice link throws `RangeError: separate voxel lattices before linking surfaces`.
- During the repack, before any commit: the interaction settings must match with `RangeError: neighboring voxels require matching interaction settings` (`enabled`, `sensor`, `activeCollisionTypes`, `contactSkin` with default 0, and the membership and filter words of `collisionGroups` and `solverGroups` with each default 0xffffffff; materials and `density` are per grid and may differ), and the packed boxes must not overlap at the rest poses with `RangeError: linked voxel surfaces must not overlap`. A rejected call changes nothing: both grids, their colliders and the world checksums stay untouched.
- Occupancy edits through [setVoxel](setVoxel.md) and [setVoxels](setVoxels.md) propagate to the peer before the call returns. An edit that would cover the peer's current boxes, for example a filled cell placed onto the seam after an owner rotates, throws `RangeError: linked voxel surfaces must not overlap` and is dropped. A later [setVoxelGridSettings](setVoxelGridSettings.md) that desynchronizes a surface pair is rejected in the same way.
- Teardown: [separateVoxelStates](separateVoxelStates.md) drops the link and re-exposes the faces, and an empty `surfaceNeighbors` list disappears from the record. [removeVoxelGrid](removeVoxelGrid.md) and the removal of an owner body repair the surviving peer automatically, leaving its `neighbors` empty and `surfaceNeighbors` undefined. In the scenario DSL a voxel link with `mode: 'surface'` routes here, and it cannot carry a `shift` (`RangeError: a voxel surface link cannot specify a shift`).

### TypeScript signatures

```ts
function linkVoxelSurfaces(world: World, a: VoxelGridHandle, b: VoxelGridHandle): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addVoxelGrid, checksum, combineVoxelStates, createWorld, getVoxel, getVoxelColliders, getVoxelGrid, linkVoxelSurfaces, realignVoxelStates, removeBody, removeVoxelGrid, separateVoxelStates, setVoxel, setVoxelGridSettings } from '@danielsimonjr/physjs';
```

### Basic Examples

Link two face-adjacent grids on separate bodies and inspect the reciprocal records.

**In[1]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [0, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
linkVoxelSurfaces(w, a, b);
const A = getVoxelGrid(w, a), B = getVoxelGrid(w, b);
console.log(JSON.stringify([A.neighbors, A.surfaceNeighbors, B.neighbors, B.surfaceNeighbors]));
console.log(A.neighborShifts ?? null);
```
**Out[1]=**
```text
[[2],[2],[1],[1]]
null
```

Repeat calls, including swapped arguments, stay silent no-ops.

**In[2]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [0, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
linkVoxelSurfaces(w, a, b);
linkVoxelSurfaces(w, a, b);
linkVoxelSurfaces(w, b, a);
console.log(JSON.stringify([getVoxelGrid(w, a).surfaceNeighbors, getVoxelGrid(w, b).surfaceNeighbors]));
```
**Out[2]=**
```text
[[2],[1]]
```

### Scope

Different cell sizes, a tangential `origin` offset and mismatched body rotations link without complaint.

**In[3]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const turned = addBody(w, { type: 'static', position: [-3, 0, 0], rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] });
const plain = addBody(w, { type: 'static', position: [3, 0, 0] });
const a = addVoxelGrid(w, turned, [[0, 0, 0]], [2, 1, 1]);
const b = addVoxelGrid(w, plain, [[0, 0, 0]], [1, 2, 1], { origin: [0, 0.5, 0] });
linkVoxelSurfaces(w, a, b);
const A = getVoxelGrid(w, a), B = getVoxelGrid(w, b);
console.log(JSON.stringify([A.neighbors, B.neighbors, A.voxelSize, B.voxelSize]));
```
**Out[3]=**
```text
[[2],[1],[2,1,1],[1,2,1]]
```

On one body a fractional relative origin cannot be lattice-coupled, but it links as a surface; a lattice link to a third grid coexists.

**In[4]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [-1, -0.625, -0.5] });
const b = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [0, -1, -0.5] });
const c = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [0, 0, -0.5] });
let lattice = '';
try {
  combineVoxelStates(w, a, b);
} catch (e) {
  lattice = e.message;
}
linkVoxelSurfaces(w, a, b);
combineVoxelStates(w, b, c);
console.log(lattice);
console.log(JSON.stringify(getVoxelGrid(w, b).neighbors));
```
**Out[4]=**
```text
voxel origins must differ by whole cells
[1,3]
```

### Properties and Relations

`separateVoxelStates` removes the link and re-exposes the faces, an empty `surfaceNeighbors` list disappears, and a later link or owner removal repairs the records.

**In[5]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [0, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
linkVoxelSurfaces(w, a, b);
separateVoxelStates(w, a, b);
const A = getVoxelGrid(w, a);
console.log(JSON.stringify([A.neighbors, A.surfaceNeighbors]));
linkVoxelSurfaces(w, b, a);
removeBody(w, left);
const B = getVoxelGrid(w, b);
console.log(JSON.stringify([B.neighbors, B.surfaceNeighbors === undefined]));
```
**Out[5]=**
```text
[[],null]
[[],true]
```

A surface pair stores no offsets, so `realignVoxelStates` does not apply; occupancy edits still propagate to the peer.

**In[6]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [0, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
linkVoxelSurfaces(w, a, b);
try {
  realignVoxelStates(w, a, b);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
setVoxel(w, a, [0, 0, 0], false);
console.log(getVoxelColliders(w, a).length, getVoxelColliders(w, b).length, getVoxel(w, a, [0, 0, 0]));
setVoxel(w, a, [0, 0, 0], true);
console.log(getVoxelColliders(w, a).length);
```
**Out[6]=**
```text
RangeError: expected linked grids on distinct bodies
0 1 false
1
```

### Possible Issues

Every precondition throws with a distinct `RangeError`: self-link, stale handle, overlapping boxes at the rest poses, an existing lattice link on the pair, and mismatched interaction settings.

**In[7]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const other = addBody(w, { type: 'static', position: [4, 0, 0] });
const a = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, other, [[0, 0, 0]], [1, 1, 1]);
const duplicate = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const c = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [1, 0, 0] });
const ghost = addVoxelGrid(w, other, [[0, 0, 0]], [1, 1, 1]);
removeVoxelGrid(w, ghost);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => linkVoxelSurfaces(w, a, a));
attempt(() => linkVoxelSurfaces(w, a, ghost));
attempt(() => linkVoxelSurfaces(w, duplicate, a));
combineVoxelStates(w, a, c);
attempt(() => linkVoxelSurfaces(w, a, c));
setVoxelGridSettings(w, b, { sensor: true });
attempt(() => linkVoxelSurfaces(w, a, b));
console.log(JSON.stringify(getVoxelGrid(w, a).neighbors));
```
**Out[7]=**
```text
RangeError: a voxel grid cannot be its own neighbor
RangeError: voxel grid handle is not live in this world
RangeError: linked voxel surfaces must not overlap
RangeError: separate voxel lattices before linking surfaces
RangeError: neighboring voxels require matching interaction settings
[4]
```

Validation runs before commit, so a rejected link leaves the checksums and both records untouched.

**In[8]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const duplicate = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const before = checksum(w);
let overlap = '';
try {
  linkVoxelSurfaces(w, a, duplicate);
} catch (e) {
  overlap = e.message;
}
console.log(overlap);
console.log(checksum(w) === before);
console.log(JSON.stringify(getVoxelGrid(w, a).neighbors));
```
**Out[8]=**
```text
linked voxel surfaces must not overlap
true
[]
```

## See Also

See [addVoxelGrid](addVoxelGrid.md) for creating grids, [combineVoxelStates](combineVoxelStates.md) for whole-lattice coupling with a shared cell size, [separateVoxelStates](separateVoxelStates.md) and [realignVoxelStates](realignVoxelStates.md) for maintaining links, [setVoxel](setVoxel.md) and [setVoxels](setVoxels.md) for occupancy edits, [setVoxelGridSettings](setVoxelGridSettings.md) for settings, [removeVoxelGrid](removeVoxelGrid.md) for removal, and [getVoxelGrid](getVoxelGrid.md) for the neighbor records.

[`addVoxelGrid`](addVoxelGrid.md) · [`combineVoxelStates`](combineVoxelStates.md) · [`separateVoxelStates`](separateVoxelStates.md) · [`realignVoxelStates`](realignVoxelStates.md) · [`setVoxel`](setVoxel.md) · [`setVoxels`](setVoxels.md) · [`setVoxelGridSettings`](setVoxelGridSettings.md) · [`removeVoxelGrid`](removeVoxelGrid.md) · [`getVoxelGrid`](getVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L594`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L594)

<!-- END GENERATED -->
