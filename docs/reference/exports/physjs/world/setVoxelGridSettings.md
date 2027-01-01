[PhysJS Reference](../../index.md) / [World](index.md) / setVoxelGridSettings

# setVoxelGridSettings

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:537`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/voxels.ts#L537)

**Usage**

```ts
setVoxelGridSettings(world, id, patch)
```

`setVoxelGridSettings(world, id, patch)` changes the material and the interaction settings of all current and future cells of a voxel grid.

## Import

```ts
import { setVoxelGridSettings } from '@danielsimonjr/physjs';
```

## Details

- `patch` can hold the material fields, `density`, `contributesMass`, `contactSkin`, `combine`, `surfaceVelocity`, `enabled`, `sensor`, the collision and solver groups, the activity masks and the event thresholds.
- A field that is not in `patch` keeps its value. A field with the value `undefined` goes back to its default.
- The settings apply to each packed collider. The handles of the colliders do not change.
- `density` changes the mass of a dynamic body, unless `contributesMass` is `false`. `surfaceVelocity` is a velocity in m/s with one component for each dimension.
- The shape data is not a setting. `origin`, the cell size and any other unknown field throw a `TypeError`.
- Linked grids must have the same `enabled`, `sensor`, `activeCollisionTypes`, `contactSkin` and groups. A change of these fields on one linked grid throws a `RangeError`. Separate the grids first. The material can be different.
- The values are also checked when the grid has no cells.
- The change is atomic. When a check fails, the call throws and the world does not change.
- The call can wake the owner body, and the bodies that touch the changed boxes or are now reached by them. The stored contact impulses of the changed boxes are removed.
- A grid handle is a counter value of one world. It holds no world identity. A handle from another world can name an unrelated live grid of `world`. The call then uses that grid and does not throw. A handle that names no live grid of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setVoxelGridSettings(world: World, id: VoxelGridHandle, patch: Partial<VoxelSettings>): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addVoxelGrid, combineVoxelStates, createWorld, getCollider, getMass, getVoxelColliders, getVoxelGrid, setVoxel, setVoxelGridSettings } from '@danielsimonjr/physjs';
```

### Basic Examples

Set the friction of the grid to 0.9. The packed collider gets the value.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
setVoxelGridSettings(world, id, { friction: 0.9 });
const friction = getCollider(world, getVoxelColliders(world, id)[0]).friction;
assert.equal(friction, 0.9);
console.log(friction);
```
**Out[1]=**
```text
0.9
```

### Scope

The settings also apply to later cells. A new cell has the friction 0.9.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0]], [1, 1]);
setVoxelGridSettings(world, id, { friction: 0.9 });
setVoxel(world, id, [5, 0], true);
const values = getVoxelColliders(world, id).map((h) => getCollider(world, h).friction);
assert.deepEqual(values, [0.9, 0.9]);
console.log(values);
```
**Out[2]=**
```text
[0.9,0.9]
```

### Properties and Relations

The density changes the mass of a dynamic body. In 2-D, two cells of 1 m by 1 m have 2 kg with `density: 1` and 6 kg with `density: 3`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const id = addVoxelGrid(world, body, [[-1, 0], [0, 0]], [1, 1], { origin: [0, -0.5] });
const before = getMass(world, body);
setVoxelGridSettings(world, id, { density: 3 });
const after = getMass(world, body);
assert.deepEqual([before, after], [2, 6]);
console.log(before, after);
```
**Out[3]=**
```text
2 6
```

The handles stay the same, because the boxes do not change.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const id = addVoxelGrid(world, addBody(world, { type: 'static' }), [[0, 0], [5, 0]], [1, 1]);
const before = getVoxelColliders(world, id);
setVoxelGridSettings(world, id, { sensor: true });
const after = getVoxelColliders(world, id);
assert.equal(after.length, 2);
assert.deepEqual(after, before);
console.log(after.length);
```
**Out[4]=**
```text
2
```

### Possible Issues

One grid of a linked pair cannot become a sensor alone.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static', position: [-1, 0] });
const right = addBody(world, { type: 'static' });
const a = addVoxelGrid(world, left, [[0, -1]], [1, 1]);
const b = addVoxelGrid(world, right, [[0, -1]], [1, 1]);
combineVoxelStates(world, a, b);
let message = '';
try {
  setVoxelGridSettings(world, a, { sensor: true });
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: neighboring voxels require matching interaction settings');
assert.equal(getVoxelGrid(world, a).settings.sensor, undefined);
console.log(message);
```
**Out[5]=**
```text
RangeError: neighboring voxels require matching interaction settings
```

A grid handle carries no world identity. A handle from world `a` sets the friction 0.1 on an unrelated grid of world `b`.

**In[6]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addVoxelGrid(a, addBody(a, { type: 'static' }), [[0, 0]], [1, 1]);
const other = addVoxelGrid(b, addBody(b, { type: 'static' }), [[0, 0]], [1, 1]);
setVoxelGridSettings(b, fromA, { friction: 0.1 });
const friction = getVoxelGrid(b, other).settings.friction;
assert.equal(friction, 0.1);
assert.equal(getVoxelGrid(a, fromA).settings.friction, undefined);
console.log(friction);
```
**Out[6]=**
```text
0.1
```

## See Also

See [`addVoxelGrid`](addVoxelGrid.md) for the first settings, [`setVoxels`](setVoxels.md) for the cells, [`getVoxelGrid`](getVoxelGrid.md) to read the settings, [`separateVoxelStates`](separateVoxelStates.md), and [`getMass`](getMass.md).

[`addVoxelGrid`](addVoxelGrid.md) · [`setVoxels`](setVoxels.md) · [`getVoxelGrid`](getVoxelGrid.md) · [`separateVoxelStates`](separateVoxelStates.md) · [`getMass`](getMass.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L537`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/voxels.ts#L537)

<!-- END GENERATED -->
