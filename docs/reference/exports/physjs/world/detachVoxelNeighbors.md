[PhysJS Reference](../../index.md) / [World](index.md) / detachVoxelNeighbors

# detachVoxelNeighbors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:678`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/voxels.ts#L678)

**Usage**

```ts
detachVoxelNeighbors(world, body)
```

`detachVoxelNeighbors(world, body)` removes the links that grids on other bodies have to the grids of `body`. `removeBody` calls it before it removes the body.

## Import

```ts
import { detachVoxelNeighbors } from '@danielsimonjr/physjs';
```

## Details

- The function is one part of the removal of a body. For normal use, `separateVoxelStates` or `removeBody` is the correct function.
- Only the grids on other bodies change. They lose the entry in `neighbors`, `surfaceNeighbors` and `neighborShifts`, and their faces at the seam are open again.
- The grids of `body` keep their own entries. After the call the link exists on one side only.
- Links between two grids on the same body do not change.
- The function does not remove a grid, a cell or a collider.
- When the body has no linked grid, the call changes nothing.
- The function does not check the handle. An old or unknown body handle changes nothing and does not throw.
- A body handle holds no world identity. A handle from another world can name an unrelated live body of `world`, and the call then removes the links of that body.

### TypeScript signatures

```ts
function detachVoxelNeighbors(world: World, body: BodyHandle): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addVoxelGrid, combineVoxelStates, createWorld, detachVoxelNeighbors, getVoxelGrid, removeBody, separateVoxelStates } from '@danielsimonjr/physjs';
```

### Basic Examples

Grid `b` on the right body loses its link to the left body. It has 1 neighbor before the call and 0 after it.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
const before = getVoxelGrid(world, b).neighbors.length;
detachVoxelNeighbors(world, left);
const after = getVoxelGrid(world, b).neighbors.length;
assert.deepEqual([before, after], [1, 0]);
console.log(before, after);
```
**Out[1]=**
```text
1 0
```

### Scope

A link between two grids on the same body stays. The count is 1.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, body, [[0, 0]], [1, 1]);
const b = addVoxelGrid(world, body, [[0, 0]], [1, 1], { origin: [1, 0] });
combineVoxelStates(world, a, b);
detachVoxelNeighbors(world, body);
const count = getVoxelGrid(world, a).neighbors.length;
assert.equal(count, 1);
console.log(count);
```
**Out[2]=**
```text
1
```

### Properties and Relations

`removeBody` does this work itself. After the removal of the left body, the right grid has 0 neighbors.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
removeBody(world, left);
const count = getVoxelGrid(world, b).neighbors.length;
assert.equal(count, 0);
assert.equal(getVoxelGrid(world, a), undefined);
console.log(count);
```
**Out[3]=**
```text
0
```

### Possible Issues

The link stays on the side of `body`: grid `a` has 1 neighbor and grid `b` has 0. Use `separateVoxelStates` to remove both sides.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
detachVoxelNeighbors(world, left);
const oneSided = [a, b].map((id) => getVoxelGrid(world, id).neighbors.length);
separateVoxelStates(world, a, b);
const clean = [a, b].map((id) => getVoxelGrid(world, id).neighbors.length);
assert.deepEqual([oneSided, clean], [[1, 0], [0, 0]]);
console.log(oneSided, clean);
```
**Out[4]=**
```text
[1,0] [0,0]
```

To repair a one-sided link, the grid that still has the entry must be the first argument. The other order leaves the entry, so grid `a` keeps 1 neighbor.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
detachVoxelNeighbors(world, left);
separateVoxelStates(world, b, a);
const wrongOrder = getVoxelGrid(world, a).neighbors.length;
separateVoxelStates(world, a, b);
const rightOrder = getVoxelGrid(world, a).neighbors.length;
assert.deepEqual([wrongOrder, rightOrder], [1, 0]);
console.log(wrongOrder, rightOrder);
```
**Out[5]=**
```text
1 0
```

A body handle carries no world identity. A handle from the world `first` removes the link of an unrelated body in the world `second`.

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
const body = getVoxelGrid(first.world, first.grids[0]).body;
detachVoxelNeighbors(second.world, body);
const counts = [first, second].map(({ world, grids }) => getVoxelGrid(world, grids[1]).neighbors.length);
assert.deepEqual(counts, [1, 0]);
console.log(counts);
```
**Out[6]=**
```text
[1,0]
```

## See Also

See [`separateVoxelStates`](separateVoxelStates.md) to remove a link on both sides, [`removeBody`](removeBody.md), [`removeVoxelGrid`](removeVoxelGrid.md), and [`combineVoxelStates`](combineVoxelStates.md).

[`separateVoxelStates`](separateVoxelStates.md) · [`removeBody`](removeBody.md) · [`removeVoxelGrid`](removeVoxelGrid.md) · [`combineVoxelStates`](combineVoxelStates.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L678`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/voxels.ts#L678)

<!-- END GENERATED -->
