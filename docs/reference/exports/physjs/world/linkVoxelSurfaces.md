[PhysJS Reference](../../index.md) / [World](index.md) / linkVoxelSurfaces

# linkVoxelSurfaces

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:591`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/voxels.ts#L591)

**Usage**

```ts
linkVoxelSurfaces(world, a, b)
```

`linkVoxelSurfaces(world, a, b)` links two voxel grids whose faces touch, also when their cell sizes, offsets or axes are different. Bodies then move over the seam without a contact with the covered faces.

## Import

```ts
import { linkVoxelSurfaces } from '@danielsimonjr/physjs';
```

## Details

- The link hides the part of a face that a box of the other grid covers. Uncovered parts stay open.
- Two boxes make a hidden patch only when they touch in one plane and each box has a face in that plane.
- The patches are calculated from the current poses at each contact pass. When the bodies move apart, the faces are open again. When they touch again, the faces are hidden again.
- The two grids must have equal `enabled`, `sensor`, `activeCollisionTypes`, `contactSkin` and groups. Boxes must not overlap when the link is made. The cell sizes and the materials can be different.
- The grids can be on one body or on two bodies. The link gives no force and does not hold the bodies together.
- The records list the other grid in `neighbors` and in `surfaceNeighbors`. There is no `neighborShifts` value, so `realignVoxelStates` is not applicable.
- An edit of one grid is checked against the current pose of the other grid. A cell that overlaps throws a `RangeError`.
- A call for a pair that has this link already changes nothing. A pair from `combineVoxelStates` throws a `RangeError`.
- The grid handles are counter values of one world. They hold no world identity. A handle from another world can name an unrelated live grid of `world`. The call then uses that grid and does not throw. A handle that names no live grid of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function linkVoxelSurfaces(world: World, a: VoxelGridHandle, b: VoxelGridHandle): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addVoxelGrid, combineVoxelStates, createWorld, findContacts, getVoxelGrid, linkVoxelSurfaces, separateVoxelStates, setPosition } from '@danielsimonjr/physjs';
```

### Basic Examples

The two chunks have cells of 1 m and of 1 m by 0.75 m. A ball near the seam has 2 contacts without the link and 1 contact with it.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, -0.75] });
const right = addBody(world, { type: 'static', position: [0, -1] });
const a = addVoxelGrid(world, left, [[0, 0]], [1, 0.75]);
const b = addVoxelGrid(world, right, [[0, 0]], [1, 1]);
const ball = addBody(world, { type: 'dynamic', position: [-0.05, 0.23] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const before = findContacts(world).length;
linkVoxelSurfaces(world, a, b);
const after = findContacts(world).length;
assert.deepEqual([before, after], [2, 1]);
console.log(before, after);
```
**Out[1]=**
```text
2 1
```

### Scope

The bodies can have different axes. The left chunk is turned by pi/2 rad, and the link still leaves 1 contact.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [0, -1], rotation: [Math.PI / 2] });
const right = addBody(world, { type: 'static', position: [0, -1] });
const a = addVoxelGrid(world, left, [[0, 0]], [1, 2]);
const b = addVoxelGrid(world, right, [[0, 0]], [1, 1]);
const ball = addBody(world, { type: 'dynamic', position: [-0.05, 0.23] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const before = findContacts(world).length;
linkVoxelSurfaces(world, a, b);
const after = findContacts(world).length;
assert.deepEqual([before, after], [2, 1]);
console.log(before, after);
```
**Out[2]=**
```text
2 1
```

### Properties and Relations

The link follows the poses. When the left chunk moves down by 0.5 m, the upper part of the right face is open, and the ball touches the corner again.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
const ball = addBody(world, { type: 'dynamic', position: [-0.05, 0.23] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
linkVoxelSurfaces(world, a, b);
const tilt = () => Math.max(...findContacts(world).map((m) => Math.abs(m.normal[0])));
const flat = tilt();
setPosition(world, left, [-1, -0.5]);
const corner = tilt();
assert.ok(flat < 1e-9);
assert.ok(corner > 0.1);
console.log(flat < 1e-9, corner > 0.1);
```
**Out[3]=**
```text
true true
```

The records contain the link, but no offset. Each grid lists 1 neighbor.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
linkVoxelSurfaces(world, a, b);
const record = getVoxelGrid(world, a);
assert.deepEqual([record.neighbors, record.surfaceNeighbors], [[b], [b]]);
assert.equal(record.neighborShifts, undefined);
console.log(record.surfaceNeighbors.length, record.neighborShifts);
```
**Out[4]=**
```text
1 undefined
```

### Possible Issues

The grids must not overlap.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
const b = addVoxelGrid(world, body, [[0, 0]], [1, 1], { origin: [0.5, 0] });
let message = '';
try {
  linkVoxelSurfaces(world, a, b);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: linked voxel surfaces must not overlap');
assert.deepEqual(getVoxelGrid(world, a).neighbors, []);
console.log(message);
```
**Out[5]=**
```text
RangeError: linked voxel surfaces must not overlap
```

A pair can have only one kind of link. Separate the grids before you change the kind.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
let message = '';
try {
  linkVoxelSurfaces(world, a, b);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: separate voxel lattices before linking surfaces');
separateVoxelStates(world, a, b);
linkVoxelSurfaces(world, a, b);
assert.deepEqual(getVoxelGrid(world, a).surfaceNeighbors, [b]);
console.log(message);
```
**Out[6]=**
```text
RangeError: separate voxel lattices before linking surfaces
```

A grid handle carries no world identity. Two handles from the world `first` link the 2 unrelated grids of the world `second`.

**In[7]:=**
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
linkVoxelSurfaces(second.world, ...first.grids);
const counts = [first, second].map(({ world, grids }) => getVoxelGrid(world, grids[0]).neighbors.length);
assert.deepEqual(counts, [0, 1]);
console.log(counts);
```
**Out[7]=**
```text
[0,1]
```

## See Also

See [`combineVoxelStates`](combineVoxelStates.md) for grids with a common lattice, [`separateVoxelStates`](separateVoxelStates.md) to remove the link, [`getVoxelGrid`](getVoxelGrid.md) for the record, and [`addVoxelGrid`](addVoxelGrid.md).

[`combineVoxelStates`](combineVoxelStates.md) · [`separateVoxelStates`](separateVoxelStates.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`addVoxelGrid`](addVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L591`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/voxels.ts#L591)

<!-- END GENERATED -->
