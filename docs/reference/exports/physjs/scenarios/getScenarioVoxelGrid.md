[PhysJS Reference](../../index.md) / [Scenarios](index.md) / getScenarioVoxelGrid

# getScenarioVoxelGrid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:437`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/scenario.ts#L437)

**Usage**

```ts
getScenarioVoxelGrid(scene, instance, id)
```

`getScenarioVoxelGrid(scene, instance, id)` resolves the live `VoxelGridHandle` for a named voxel grid `id` declared on `instance` in `scene`, throwing a `RangeError` if the instance, grid name, or live grid binding is missing or stale.

## Import

```ts
import { getScenarioVoxelGrid } from '@danielsimonjr/physjs';
```

## Details

- Looks up `instance` in `scene.bodies` and then `id` in `scene.voxelGrids.get(instance)`. Throws a `RangeError` if the instance is unknown (`unknown instance reference`) or has no voxel grid named `id` (`unknown voxel grid`).
- Verifies that `scene.world.colliders.voxels?.byHandle.get(handle)?.body` still matches the instance's `BodyHandle`; if the voxel grid was removed from `scene.world` (for example with `removeVoxelGrid`), throws a `RangeError` (`stale voxel grid`).
- The returned `VoxelGridHandle` remains valid across cell, neighbor, and material edits (`setVoxel`, `setVoxels`, `setVoxelGridSettings`, `combineVoxelStates`) and can be passed to `getVoxelGrid`.
- Named voxel grids are instantiated per instance from `asset.voxelGrids` in `createScenario` and `loadScenario`, so separate instances of the same asset own distinct handles.

### TypeScript signatures

```ts
function getScenarioVoxelGrid(scene: LoadedScenario, instance: string, id: string): VoxelGridHandle
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createScenario, getScenarioVoxelGrid, getVoxelGrid, removeVoxelGrid, setVoxel } from '@danielsimonjr/physjs';
```

### Basic Examples

Resolve a named voxel grid from a 2-D scenario and inspect its live cell count.

**In[1]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, -9.81] },
  assets: [{
    id: 'block',
    body: { type: 'static' },
    voxelGrids: [{ id: 'tiles', voxelSize: [1, 1], cells: [[0, 0], [1, 0], [2, 0]] }],
  }],
  instances: [{ id: 'platform', asset: 'block', position: [0, 0] }],
});
const handle = getScenarioVoxelGrid(scene, 'platform', 'tiles');
const grid = getVoxelGrid(scene.world, handle);
assert.equal(grid.cells.length, 3);
console.log(grid.cells.length);
```
**Out[1]=**
```text
3
```

### Scope

The handle remains valid after editing cells in place with `setVoxel`, and separate instances own independent grids.

**In[2]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 3, gravity: [0, -9.81, 0] },
  assets: [{
    id: 'crate',
    body: { type: 'static' },
    voxelGrids: [{ id: 'core', voxelSize: [0.5, 0.5, 0.5], cells: [[0, 0, 0], [1, 0, 0]] }],
  }],
  instances: [
    { id: 'a', asset: 'crate', position: [0, 0, 0] },
    { id: 'b', asset: 'crate', position: [4, 0, 0] },
  ],
});
const ha = getScenarioVoxelGrid(scene, 'a', 'core');
const hb = getScenarioVoxelGrid(scene, 'b', 'core');
assert.notEqual(ha, hb);
setVoxel(scene.world, ha, [0, 1, 0], true);
const countA = getVoxelGrid(scene.world, getScenarioVoxelGrid(scene, 'a', 'core')).cells.length;
const countB = getVoxelGrid(scene.world, hb).cells.length;
assert.equal(countA, 3);
assert.equal(countB, 2);
console.log(countA, countB);
```
**Out[2]=**
```text
3 2
```

### Properties and Relations

While live, `getScenarioVoxelGrid(scene, instance, id)` returns the exact handle stored in `scene.voxelGrids.get(instance).get(id)`.

**In[3]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [{
    id: 'tile',
    body: { type: 'static' },
    voxelGrids: [{ id: 'g', voxelSize: [1, 1], cells: [[0, 0]] }],
  }],
  instances: [{ id: 't1', asset: 'tile' }],
});
const h = getScenarioVoxelGrid(scene, 't1', 'g');
const raw = scene.voxelGrids.get('t1').get('g');
assert.equal(h, raw);
console.log(h === raw);
```
**Out[3]=**
```text
true
```

### Possible Issues

Removing the voxel grid from `scene.world` causes `getScenarioVoxelGrid` to throw a `RangeError` for the stale handle.

**In[4]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [{
    id: 'tile',
    body: { type: 'static' },
    voxelGrids: [{ id: 'g', voxelSize: [1, 1], cells: [[0, 0]] }],
  }],
  instances: [{ id: 't1', asset: 'tile' }],
});
const h = getScenarioVoxelGrid(scene, 't1', 'g');
removeVoxelGrid(scene.world, h);
let stale = false;
try {
  getScenarioVoxelGrid(scene, 't1', 'g');
} catch (err) {
  stale = err instanceof RangeError;
}
assert.equal(stale, true);
console.log(stale);
```
**Out[4]=**
```text
true
```

## See Also

See [`createScenario`](createScenario.md), [`getScenarioChain`](getScenarioChain.md), [`addVoxelGrid`](../world/addVoxelGrid.md), and [`getVoxelGrid`](../world/getVoxelGrid.md).

[`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`addVoxelGrid`](../world/addVoxelGrid.md) · [`getVoxelGrid`](../world/getVoxelGrid.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L437`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/scenario.ts#L437)

<!-- END GENERATED -->
