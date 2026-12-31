[PhysJS Reference](../../index.md) / [World](index.md) / combineVoxelStates

# combineVoxelStates

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:556`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L556)

**Usage**

```ts
combineVoxelStates(world, a, b, shift?)
```

`combineVoxelStates(world, a, b, shift?)` links two voxel grids that share one lattice, so that bodies move over the seam between them without a contact with the hidden faces.

## Import

```ts
import { combineVoxelStates } from '@danielsimonjr/physjs';
```

## Details

- Without a link, a body that slides over the seam can collide with the side face of the next grid. The link hides the parts of the faces that the other grid covers.
- The grids stay separate. Each one keeps its handle, its cells, its material and its body. The link gives no force and does not hold the bodies together.
- The cell sizes must be equal, the two bodies must have the same orientation, and the origins must differ by whole cells. If not, the call throws a `RangeError`.
- `enabled`, `sensor`, `activeCollisionTypes`, `contactSkin` and the groups of both grids must be equal. Filled cells must not overlap.
- `shift` is the origin of `b` relative to `a`, in cells. The function calculates this value from the poses. When you supply it, it is only a check, and a different value throws a `RangeError`.
- The grids can be on one body or on two bodies. For two bodies, both records store the offset in cells in `neighborShifts`.
- Later edits of one grid update the hidden faces of the other grid automatically.
- When the bodies move, contacts use the current poses. The seam is smooth when the two bodies have the same orientation and the offset is a whole number of cells. In each other pose the faces are open again. Call `realignVoxelStates` to store the new offset.
- A call for a pair that is already linked changes nothing. A pair from `linkVoxelSurfaces` throws a `RangeError`.
- The grid handles are counter values of one world. They hold no world identity. A handle from another world can name an unrelated live grid of `world`. The call then uses that grid and does not throw. A handle that names no live grid of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function combineVoxelStates(world: World, a: VoxelGridHandle, b: VoxelGridHandle, shift?: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addVoxelGrid, combineVoxelStates, createWorld, findContacts, getVoxelGrid, linkVoxelSurfaces, setVoxel } from '@danielsimonjr/physjs';
```

### Basic Examples

A ball is on the flat top, 0.05 m from the seam. Without a link it has 2 contacts, and one of them is at the hidden corner. The link leaves 1 contact.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
const ball = addBody(world, { type: 'dynamic', position: [-0.05, 0.23] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const before = findContacts(world).length;
combineVoxelStates(world, a, b);
const after = findContacts(world).length;
assert.deepEqual([before, after], [2, 1]);
console.log(before, after);
```
**Out[1]=**
```text
2 1
```

### Scope

Two grids on one body are linked through their origins. This link stores no `neighborShifts`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
const b = addVoxelGrid(world, body, [[0, 0]], [1, 1], { origin: [1, 0] });
combineVoxelStates(world, a, b, [1, 0]);
const record = getVoxelGrid(world, a);
assert.deepEqual(record.neighbors, [b]);
assert.equal(record.neighborShifts, undefined);
console.log(record.neighbors.length, record.neighborShifts);
```
**Out[2]=**
```text
1 undefined
```

### Properties and Relations

The two records store opposite offsets: 1 cell and -1 cell.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
const ab = getVoxelGrid(world, a).neighborShifts.get(b);
const ba = getVoxelGrid(world, b).neighborShifts.get(a);
assert.deepEqual([ab, ba], [[1, 0], [-1, 0]]);
console.log(ab, ba);
```
**Out[3]=**
```text
[1,0] [-1,0]
```

The link follows edits. When the left cell is removed, the corner of the right grid is open again, and the contact normal has an x component.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
const ball = addBody(world, { type: 'dynamic', position: [-0.05, 0.23] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
combineVoxelStates(world, a, b);
const flat = Math.abs(findContacts(world)[0].normal[0]);
setVoxel(world, a, [0, -1], false);
const corner = Math.abs(findContacts(world)[0].normal[0]);
assert.ok(flat < 1e-9);
assert.ok(corner > 0.1);
console.log(flat < 1e-9, corner > 0.1);
```
**Out[4]=**
```text
true true
```

### Possible Issues

A part of a cell is not a correct offset. Use `linkVoxelSurfaces` when the lattices do not agree.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
const b = addVoxelGrid(world, body, [[0, 0]], [1, 1], { origin: [1, 0.25] });
let message = '';
try {
  combineVoxelStates(world, a, b);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: voxel origins must differ by whole cells');
linkVoxelSurfaces(world, a, b);
assert.deepEqual(getVoxelGrid(world, a).surfaceNeighbors, [b]);
console.log(message);
```
**Out[5]=**
```text
RangeError: voxel origins must differ by whole cells
```

A grid handle carries no world identity. Two handles from the world `first` link the 2 unrelated grids of the world `second`.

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
combineVoxelStates(second.world, ...first.grids);
const counts = [first, second].map(({ world, grids }) => getVoxelGrid(world, grids[0]).neighbors.length);
assert.deepEqual(counts, [0, 1]);
console.log(counts);
```
**Out[6]=**
```text
[0,1]
```

## See Also

See [`separateVoxelStates`](separateVoxelStates.md) to remove the link, [`realignVoxelStates`](realignVoxelStates.md) after a move of whole cells, [`linkVoxelSurfaces`](linkVoxelSurfaces.md) for grids without a common lattice, [`getVoxelGrid`](getVoxelGrid.md), and [`addVoxelGrid`](addVoxelGrid.md).

[`separateVoxelStates`](separateVoxelStates.md) · [`realignVoxelStates`](realignVoxelStates.md) · [`linkVoxelSurfaces`](linkVoxelSurfaces.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`addVoxelGrid`](addVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L556`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/voxels.ts#L556)

<!-- END GENERATED -->
