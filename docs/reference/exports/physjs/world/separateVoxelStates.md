[PhysJS Reference](../../index.md) / [World](index.md) / separateVoxelStates

# separateVoxelStates

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:656`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/voxels.ts#L656)

**Usage**

```ts
separateVoxelStates(world, a, b)
```

`separateVoxelStates(world, a, b)` removes the link between two voxel grids. The faces at the seam are open again, and later edits of one grid do not update the other.

## Import

```ts
import { separateVoxelStates } from '@danielsimonjr/physjs';
```

## Details

- The function removes both kinds of link: from `combineVoxelStates` and from `linkVoxelSurfaces`.
- Both records lose the entry in `neighbors`, `surfaceNeighbors` and `neighborShifts`. Links to other grids stay.
- The function does not move a body and does not change a cell. The collider handles stay the same.
- After the separation a body that slides over the seam can collide with the side face of the next grid.
- The interaction settings of the two grids can be different after the separation, and their cells can overlap.
- When the grids are not linked, the call changes nothing. Both handles must still name live grids.
- An edit of a solid, enabled grid can wake the owner body and the bodies that touch the changed boxes or are now reached by them. Boxes of a sensor grid or a disabled grid wake no other body. The stored contact impulses of the changed boxes are removed.
- The grid handles are counter values of one world. They hold no world identity. A handle from another world can name an unrelated live grid of `world`. The call then uses that grid and does not throw. A handle that names no live grid of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function separateVoxelStates(world: World, a: VoxelGridHandle, b: VoxelGridHandle): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addVoxelGrid, checksum, combineVoxelStates, createWorld, findContacts, getVoxelGrid, linkVoxelSurfaces, overlap, separateVoxelStates, setVoxel } from '@danielsimonjr/physjs';
```

### Basic Examples

A ball near the seam has 1 contact with the link and 2 contacts after the separation.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
const ball = addBody(world, { type: 'dynamic', position: [-0.05, 0.23] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
combineVoxelStates(world, a, b);
const before = findContacts(world).length;
separateVoxelStates(world, a, b);
const after = findContacts(world).length;
assert.deepEqual([before, after], [1, 2]);
console.log(before, after);
```
**Out[1]=**
```text
1 2
```

### Scope

The function also removes a surface link. The record has 0 neighbors, and `surfaceNeighbors` is not there.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
linkVoxelSurfaces(world, a, b);
separateVoxelStates(world, a, b);
const record = getVoxelGrid(world, b);
assert.equal(record.neighbors.length, 0);
assert.equal(record.surfaceNeighbors, undefined);
console.log(record.neighbors.length, record.surfaceNeighbors);
```
**Out[2]=**
```text
0 undefined
```

### Properties and Relations

Only one link is removed. The middle grid of a row of 3 keeps its link to the last grid.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const [a, b, c] = [0, 1, 2].map((x) => addVoxelGrid(world, body, [[0, 0]], [1, 1], { origin: [x, 0] }));
combineVoxelStates(world, a, b);
combineVoxelStates(world, b, c);
separateVoxelStates(world, a, b);
const { neighbors } = getVoxelGrid(world, b);
assert.deepEqual(neighbors, [c]);
console.log(neighbors.length);
```
**Out[3]=**
```text
1
```

A second call changes nothing, so the checksum is the same.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
separateVoxelStates(world, a, b);
const before = checksum(world);
separateVoxelStates(world, b, a);
const same = checksum(world) === before;
assert.equal(same, true);
console.log(same);
```
**Out[4]=**
```text
true
```

### Possible Issues

Without the link there is no overlap check. An edit can now put a cell of `a` into the filled cell of `b`, and grid `a` has 2 cells.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
assert.throws(() => setVoxel(world, a, [1, -1], true), /must not overlap/);
separateVoxelStates(world, a, b);
setVoxel(world, a, [1, -1], true);
const count = getVoxelGrid(world, a).cells.length;
assert.equal(count, 2);
console.log(count);
```
**Out[5]=**
```text
2
```

A grid handle carries no world identity. Two handles from the world `first` separate the 2 unrelated grids of the world `second`.

**In[6]:=**
```ts
const make = () => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const grids = [-1, 0].map((x) =>
    addVoxelGrid(world, addBody(world, { type: 'static', position: [x, 0] }), [[0, 0]], [1, 1])
  );
  return { world, grids };
};
const first = make();
const second = make();
combineVoxelStates(first.world, ...first.grids);
combineVoxelStates(second.world, ...second.grids);
separateVoxelStates(second.world, ...first.grids);
const counts = [first, second].map(({ world, grids }) => getVoxelGrid(world, grids[0]).neighbors.length);
assert.deepEqual(counts, [1, 0]);
console.log(counts);
```
**Out[6]=**
```text
[1,0]
```

## See Also

See [`combineVoxelStates`](combineVoxelStates.md) and [`linkVoxelSurfaces`](linkVoxelSurfaces.md) to make a link, [`removeVoxelGrid`](removeVoxelGrid.md) to remove a complete grid, and [`getVoxelGrid`](getVoxelGrid.md) for the record.

[`combineVoxelStates`](combineVoxelStates.md) · [`linkVoxelSurfaces`](linkVoxelSurfaces.md) · [`removeVoxelGrid`](removeVoxelGrid.md) · [`getVoxelGrid`](getVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L656`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/voxels.ts#L656)

<!-- END GENERATED -->
