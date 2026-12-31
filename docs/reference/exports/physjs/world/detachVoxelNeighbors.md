[PhysJS Reference](../../index.md) / [World](index.md) / detachVoxelNeighbors

# detachVoxelNeighbors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:681`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L681)

**Usage**

```ts
detachVoxelNeighbors(world, body)
```

`detachVoxelNeighbors(world, body)` drops every voxel link that points from a grid on another body to a grid on `body`: the handle leaves the survivor's `neighbors`, `neighborShifts` and `surfaceNeighbors`, and the survivor repacks its collision geometry in the same publish. The call returns `undefined`; links between two grids of `body` itself are left as they are.

## Import

```ts
import { detachVoxelNeighbors } from '@danielsimonjr/physjs';
```

## Details

- For each live grid `g` with `g.body === body` and each handle `other` in `g.neighbors`, when the grid of `other` lives on a different body, the survivor is republished with `other`'s link removed. Two grids of `body` linked to the same survivor accumulate into one republish, and the repair covers both link kinds: lattice links from [`combineVoxelStates`](combineVoxelStates.md) and face-seam links from [`linkVoxelSurfaces`](linkVoxelSurfaces.md).
- The republish repairs the survivor's collision geometry: a box keeps its collider handle when its extents are unchanged, the body-local `adjacent` seam patches held for the removed cross-body link are dropped, and when the removed link was the grid's last, its `neighborShifts` and `surfaceNeighbors` keys drop out of the record (`neighbors` stays, possibly empty).
- Links between two grids on the same `body` are left intact: those grids, their colliders and their links disappear together when [`removeBody`](removeBody.md) deletes the body.
- The call validates nothing and never throws: a world without a voxel store, a stale body handle, or a body with no external neighbors returns `undefined` without republishing anything.
- The repair is one-sided. The call removes neither the grids nor the colliders of `body`, and its grids keep their outgoing links; only the inbound links of survivors are cleared. [`removeBody`](removeBody.md) then deletes the departing grids themselves.
- [`removeBody`](removeBody.md) calls this before deleting the body's colliders and grid records, so survivors hold no handles to geometry about to disappear. [`removeVoxelGrid`](removeVoxelGrid.md) performs the same neighbor repair for one removed grid automatically.
- Works in 2-D and 3-D worlds alike; any world that accepts voxel grids accepts the detach.

### TypeScript signatures

```ts
function detachVoxelNeighbors(world: World, body: BodyHandle): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addVoxelGrid, combineVoxelStates, createWorld, getBodyVoxelGrids, getCollider, getVoxelColliders, getVoxelGrid, linkVoxelSurfaces, removeBody, removeVoxelGrid } from '@danielsimonjr/physjs';
```

### Basic Examples

Detach the neighbors of a body and inspect the survivor's record: `neighbors` empties, `neighborShifts` drops out, and the departing grid's record is untouched.

**In[1]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [1, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
combineVoxelStates(w, a, b);
detachVoxelNeighbors(w, right);
const A = getVoxelGrid(w, a);
console.log(JSON.stringify([A.neighbors, A.neighborShifts === undefined, getVoxelGrid(w, b).neighbors]));
```
**Out[1]=**
```text
[[],true,[1]]
```

The survivor's colliders repack: the `adjacent` seam patches held for the cross-body link vanish, and the box keeps its collider handle.

**In[2]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [0, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
const block = () => getCollider(w, getVoxelColliders(w, a)[0]).voxel;
combineVoxelStates(w, a, b);
const hadSeam = Array.isArray(block().adjacent);
detachVoxelNeighbors(w, right);
console.log(JSON.stringify([getVoxelColliders(w, a).length, hadSeam, block().adjacent === undefined]));
```
**Out[2]=**
```text
[1,true,true]
```

### Scope

A surface link from `linkVoxelSurfaces` is repaired the same way: `surfaceNeighbors` drops out with the `neighbors` entry.

**In[3]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [0, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const c = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
linkVoxelSurfaces(w, a, c);
console.log(JSON.stringify(getVoxelGrid(w, a).surfaceNeighbors));
detachVoxelNeighbors(w, right);
const A = getVoxelGrid(w, a);
console.log(JSON.stringify([A.neighbors, A.surfaceNeighbors === undefined]));
```
**Out[3]=**
```text
[2]
[[],true]
```

Links between two grids of the same body are not touched; detaching that body leaves the survivor's `neighbors` entry and drops no keys.

**In[4]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const c = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [1, 0, 0] });
combineVoxelStates(w, a, c);
detachVoxelNeighbors(w, body);
const A = getVoxelGrid(w, a);
console.log(JSON.stringify([A.neighbors, A.neighborShifts === undefined]));
```
**Out[4]=**
```text
[[2],true]
```

### Properties and Relations

`removeBody` runs the repair automatically: after the body is gone the survivor is clean and the departing grid and its colliders are deleted.

**In[5]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [0, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
combineVoxelStates(w, a, b);
removeBody(w, right);
console.log(JSON.stringify([getVoxelGrid(w, a).neighbors, getVoxelGrid(w, b), getVoxelColliders(w, a).length]));
```
**Out[5]=**
```text
[[],null,1]
```

An external grid linked to two grids of the departing body is repaired once: both handles leave its record.

**In[6]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [1, 0, 0] });
const a = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1]);
const c = addVoxelGrid(w, body, [[0, 0, 0]], [1, 1, 1], { origin: [1, 0, 0] });
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
combineVoxelStates(w, a, b);
combineVoxelStates(w, c, b);
console.log(JSON.stringify(getVoxelGrid(w, b).neighbors));
detachVoxelNeighbors(w, body);
const B = getVoxelGrid(w, b);
console.log(JSON.stringify([B.neighbors, B.neighborShifts === undefined]));
```
**Out[6]=**
```text
[1,2]
[[],true]
```

### Possible Issues

The call validates nothing: a body without external neighbors, and even a stale body handle, detach silently and keep the world's grids.

**In[7]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const lone = addBody(w, { type: 'static' });
const a = addVoxelGrid(w, lone, [[0, 0]], [1, 1]);
const gone = addBody(w, { type: 'static' });
removeBody(w, gone);
detachVoxelNeighbors(w, lone);
detachVoxelNeighbors(w, gone);
console.log(JSON.stringify(getVoxelGrid(w, a).neighbors));
```
**Out[7]=**
```text
[]
```

A direct call is one-sided: the departing body's grids, colliders and outgoing links all survive the detach, and only a teardown removes them.

**In[8]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const left = addBody(w, { type: 'static', position: [-1, 0, 0] });
const right = addBody(w, { type: 'static', position: [0, 0, 0] });
const a = addVoxelGrid(w, left, [[0, 0, 0]], [1, 1, 1]);
const b = addVoxelGrid(w, right, [[0, 0, 0]], [1, 1, 1]);
combineVoxelStates(w, a, b);
detachVoxelNeighbors(w, right);
console.log(JSON.stringify([getVoxelGrid(w, b) !== undefined, getVoxelColliders(w, b).length, getBodyVoxelGrids(w, right).length]));
removeBody(w, right);
console.log(JSON.stringify(getVoxelGrid(w, b) !== undefined));
```
**Out[8]=**
```text
[true,1,1]
false
```

## See Also

See [`combineVoxelStates`](combineVoxelStates.md) and [`linkVoxelSurfaces`](linkVoxelSurfaces.md) for the link kinds it repairs, [`separateVoxelStates`](separateVoxelStates.md) for separating one pair in both directions, [`removeVoxelGrid`](removeVoxelGrid.md) and [`removeBody`](removeBody.md) for the teardowns that rely on the repair, and [`getVoxelGrid`](getVoxelGrid.md) with [`getBodyVoxelGrids`](getBodyVoxelGrids.md) for inspecting the records.

[`combineVoxelStates`](combineVoxelStates.md) · [`linkVoxelSurfaces`](linkVoxelSurfaces.md) · [`separateVoxelStates`](separateVoxelStates.md) · [`removeVoxelGrid`](removeVoxelGrid.md) · [`removeBody`](removeBody.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L681`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L681)

<!-- END GENERATED -->
