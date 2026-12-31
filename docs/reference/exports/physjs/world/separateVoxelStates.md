[PhysJS Reference](../../index.md) / [World](index.md) / separateVoxelStates

# separateVoxelStates

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:659`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L659)

**Usage**

```ts
separateVoxelStates(world, a, b)
```

`separateVoxelStates(world, a, b)` removes the neighbor coupling between two voxel grids: both records stop listing each other, the stored reciprocal offsets and surface link vanish, and the faces at the former shared boundary become exposed collision geometry again. The call returns `undefined`; for any pair not currently linked it is a silent no-op.

## Import

```ts
import { separateVoxelStates } from '@danielsimonjr/physjs';
```

## Details

- Both handles must be live in `world` (`RangeError: voxel grid handle is not live in this world`); liveness is checked before anything else. The call acts only when the record of `a` lists `b` in `neighbors` — a coupling that only [`combineVoxelStates`](combineVoxelStates.md) (lattice link) or [`linkVoxelSurfaces`](linkVoxelSurfaces.md) (surface link) creates, always in both directions. Any other pair is a silent no-op: no publish, no collider churn, no [`checksum`](checksum.md) change. Unlike the two linkers, there is no self-pair guard, so `separateVoxelStates(w, x, x)` is also a silent no-op because a grid is never its own neighbor.
- Separation is order-insensitive: `separateVoxelStates(w, b, a)` removes the same shared coupling as `separateVoxelStates(w, a, b)`.
- The republish writes two replacement records. Each side drops the other from its sorted `neighbors` list, deletes the stored offset in `neighborShifts`, and removes the surface entry; when a list empties the whole property is dropped, so [`getVoxelGrid`](getVoxelGrid.md) reads `neighborShifts === undefined` and `surfaceNeighbors === undefined` for a fully separated grid.
- The repack drops the seam occlusion: the per-face `hidden` patches recorded on the colliders and the cross-body `adjacent` entries clear, so faces at the former shared boundary become exposed collision geometry. Contacts and swept casts filtered or merged across the seam reappear immediately: a ball resting across the seam of two coupled chunks reports one manifold while coupled and two after separation. A surviving packed box keeps its collider handle, so [`getVoxelColliders`](getVoxelColliders.md) returns the same handles across the call.
- After separation each grid validates occupancy edits against its own cells only. The cell that [`setVoxel`](setVoxel.md) rejects with `RangeError: coupled voxel grids must not overlap` while linked is accepted afterward, so the two lattices can later be filled into overlapping cells; the call neither moves bodies nor merges the colliders.
- Companions: [`combineVoxelStates`](combineVoxelStates.md) re-establishes the lattice link with its full validation (shared `voxelSize` per axis, matching interaction settings, parallel body axes, whole-cell current offset), [`linkVoxelSurfaces`](linkVoxelSurfaces.md) restores face-only coverage, and [`realignVoxelStates`](realignVoxelStates.md) applies only while the lattice link and its stored offsets exist, throwing `RangeError: expected linked grids on distinct bodies` after separation. A pair still carrying a surface link refuses the lattice linker with `RangeError: separate voxel surfaces before combining lattices` until separated. [`detachVoxelNeighbors`](detachVoxelNeighbors.md) and [`removeVoxelGrid`](removeVoxelGrid.md) run the neighbor-side cleanup automatically when an owner body or a grid disappears.

### TypeScript signatures

```ts
function separateVoxelStates(world: World, a: VoxelGridHandle, b: VoxelGridHandle): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addVoxelGrid, checksum, combineVoxelStates, createWorld, findContacts, getCollider, getVoxel, getVoxelColliders, getVoxelGrid, linkVoxelSurfaces, realignVoxelStates, removeVoxelGrid, setVoxel } from '@danielsimonjr/physjs';
```

### Basic Examples

A ball resting across the seam of two coupled chunks reports one merged manifold; after separation the exposed faces produce both contacts again.

**In[1]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, -10, 0], solver: { broadphase: 'tree', recycleContacts: true } });
const body = addBody(w, { type: 'static' });
const cells = [];
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 5; k++) cells.push([i, j, k]);
const a = addVoxelGrid(w, body, cells, [1, 1, 1], { origin: [-4, -4, -2.5], friction: 0 });
const b = addVoxelGrid(w, body, cells, [1, 1, 1], { origin: [0, -4, -2.5], friction: 0 });
const mover = addBody(w, { type: 'dynamic', position: [-0.05, 0.23, 0] });
addCollider(w, mover, { shape: { type: 'sphere', radius: 0.25 }, density: 1 });
const contacts = () => findContacts(w).length;
console.log(contacts());
combineVoxelStates(w, a, b);
console.log(contacts());
separateVoxelStates(w, a, b);
console.log(contacts());
```
**Out[1]=**
```text
2
1
2
```

Separation clears the recorded seam patches and the neighbor entries of both records; the collider handle survives.

**In[2]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, body, [[0, 0, 0], [1, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [2, 0, 0] });
combineVoxelStates(w, a, b);
const h = getVoxelColliders(w, a)[0];
console.log(getCollider(w, h).voxel.hidden.length, JSON.stringify(getVoxelGrid(w, a).neighbors));
separateVoxelStates(w, a, b);
console.log(
  getCollider(w, h).voxel.hidden.length,
  JSON.stringify(getVoxelGrid(w, a).neighbors),
  JSON.stringify(getVoxelGrid(w, b).neighbors)
);
```
**Out[2]=**
```text
1 [2]
0 [] []
```

### Scope

Only a currently linked pair is acted on: an unlinked pair, an already separated pair and the self pair are silent no-ops, and the link removal is order-insensitive.

**In[3]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [2, 0, 0] });
const before = checksum(w);
separateVoxelStates(w, a, b);
console.log(checksum(w) === before);
separateVoxelStates(w, a, a);
combineVoxelStates(w, a, b);
separateVoxelStates(w, b, a);
console.log(JSON.stringify([getVoxelGrid(w, a).neighbors, getVoxelGrid(w, b).neighbors]));
```
**Out[3]=**
```text
true
[[],[]]
```

### Properties and Relations

While linked, an occupancy edit reaching into the neighbor's cell is rejected against the rest lattice; after separation the same edit is accepted because validation is per grid only.

**In[4]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [0, 0, 0] });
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
attempt(() => setVoxel(w, a, [1, 0, 0], true));
separateVoxelStates(w, a, b);
setVoxel(w, a, [1, 0, 0], true);
console.log(getVoxel(w, a, [1, 0, 0]), getVoxel(w, b, [0, 0, 0]));
```
**Out[4]=**
```text
RangeError: coupled voxel grids must not overlap
true true
```

Separation also removes a surface link, which is what lets the lattice linker accept the pair afterward: the surface linker refuses a combine until separated.

**In[5]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [0, 0, 0] });
const right = addBody(w, { type: 'static', position: [1, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
linkVoxelSurfaces(w, a, b);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => combineVoxelStates(w, a, b));
separateVoxelStates(w, a, b);
const A = getVoxelGrid(w, a),
  B = getVoxelGrid(w, b);
console.log(JSON.stringify([A.neighbors, A.surfaceNeighbors ?? null, B.neighbors, B.surfaceNeighbors ?? null]));
combineVoxelStates(w, a, b);
const C = getVoxelGrid(w, a);
console.log(JSON.stringify([C.neighbors, C.neighborShifts.get(b)]));
```
**Out[5]=**
```text
RangeError: separate voxel surfaces before combining lattices
[[],null,[],null]
[[2],[1,0,0]]
```

### Possible Issues

Liveness is checked before anything else: the stale handle of a removed grid throws even though the pair was never linked.

**In[6]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [5, 0, 0] });
separateVoxelStates(w, a, b);
console.log(JSON.stringify([getVoxelGrid(w, a).neighbors, getVoxelGrid(w, b).neighbors]));
removeVoxelGrid(w, b);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => separateVoxelStates(w, a, b));
```
**Out[6]=**
```text
[[],[]]
RangeError: voxel grid handle is not live in this world
```

The lattice-only companions stop applying: `realignVoxelStates`, which was silent on the linked pair, throws once the stored offsets are gone.

**In[7]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [0, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
combineVoxelStates(w, a, b);
realignVoxelStates(w, a, b);
separateVoxelStates(w, a, b);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => realignVoxelStates(w, a, b));
console.log(JSON.stringify([getVoxelGrid(w, a).neighbors, getVoxelGrid(w, b).neighborShifts ?? null]));
```
**Out[7]=**
```text
RangeError: expected linked grids on distinct bodies
[[],null]
```

## See Also

See [`combineVoxelStates`](combineVoxelStates.md) for re-establishing the lattice link, [`linkVoxelSurfaces`](linkVoxelSurfaces.md) for face-only coupling, [`realignVoxelStates`](realignVoxelStates.md) for adopting moved offsets while linked, [`setVoxel`](setVoxel.md) for occupancy edits, [`getVoxelGrid`](getVoxelGrid.md) and [`getVoxelColliders`](getVoxelColliders.md) for the records a separation rewrites, and [`detachVoxelNeighbors`](detachVoxelNeighbors.md) for the automatic cleanup when an owner body is removed.

[`combineVoxelStates`](combineVoxelStates.md) · [`linkVoxelSurfaces`](linkVoxelSurfaces.md) · [`realignVoxelStates`](realignVoxelStates.md) · [`setVoxel`](setVoxel.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`getVoxelColliders`](getVoxelColliders.md) · [`removeVoxelGrid`](removeVoxelGrid.md) · [`detachVoxelNeighbors`](detachVoxelNeighbors.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L659`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L659)

<!-- END GENERATED -->
