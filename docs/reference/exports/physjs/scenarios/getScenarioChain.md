[PhysJS Reference](../../index.md) / [Scenarios](index.md) / getScenarioChain

# getScenarioChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:427`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/scenario.ts#L427)

**Usage**

```ts
getScenarioChain(scene, instance, id)
```

`getScenarioChain(scene, instance, id)` resolves the live `ChainHandle` for a named one-sided planar chain `id` declared on `instance` in `scene`, throwing a `RangeError` if the instance, chain name, or live chain binding is missing or stale.

## Import

```ts
import { getScenarioChain } from '@danielsimonjr/physjs';
```

## Details

- Looks up `instance` in `scene.bodies` and then looks up `id` in `scene.chains.get(instance)`. Throws a `RangeError` if the instance is unknown (`unknown instance reference`) or has no chain named `id` (`unknown chain`).
- Verifies that `scene.world.colliders.chains?.byHandle.get(handle)?.body` still equals the instance's `BodyHandle`; if the chain was removed from `scene.world` (for example with `removeChain`), throws a `RangeError` (`stale chain`).
- The returned `ChainHandle` can be passed to chain inspection and editing functions such as `getChain`, `setChainMaterial`, `setChainVertices`, and `removeChain`.
- Named chains are instantiated per instance from `asset.chains` when `createScenario` or `loadScenario` runs, so two instances of the same asset receive distinct `ChainHandle` values.

### TypeScript signatures

```ts
function getScenarioChain(scene: LoadedScenario, instance: string, id: string): ChainHandle
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createScenario, getChain, getScenarioChain, removeChain, setChainMaterial } from '@danielsimonjr/physjs';
```

### Basic Examples

Resolve a named chain from a 2-D scenario and inspect its vertex count and material.

**In[1]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, -9.81] },
  assets: [{
    id: 'terrain',
    body: { type: 'static' },
    chains: [{ id: 'floor', vertices: [[-5, 0], [0, 0], [5, 1]], friction: 0.4 }],
  }],
  instances: [{ id: 'ground', asset: 'terrain', position: [0, 0] }],
});
const handle = getScenarioChain(scene, 'ground', 'floor');
const chain = getChain(scene.world, handle);
assert.equal(chain.vertices.length, 3);
assert.equal(chain.handles.length, 2);
console.log(chain.vertices.length, chain.handles.length);
```
**Out[1]=**
```text
3 2
```

### Scope

Two instances of the same asset each receive an independent chain handle that can be updated separately.

**In[2]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, -9.81] },
  assets: [{
    id: 'ramp',
    body: { type: 'static' },
    chains: [{ id: 'deck', vertices: [[0, 0], [4, 1]] }],
  }],
  instances: [
    { id: 'left', asset: 'ramp', position: [-6, 0] },
    { id: 'right', asset: 'ramp', position: [2, 0] },
  ],
});
const hLeft = getScenarioChain(scene, 'left', 'deck');
const hRight = getScenarioChain(scene, 'right', 'deck');
assert.notEqual(hLeft, hRight);
setChainMaterial(scene.world, hLeft, { friction: 0.9 });
assert.equal(getChain(scene.world, hLeft).body, scene.bodies.get('left'));
assert.equal(getChain(scene.world, hRight).body, scene.bodies.get('right'));
assert.equal(getChain(scene.world, hLeft).vertices.length, 2);
console.log(hLeft !== hRight, getChain(scene.world, hLeft).vertices.length);
```
**Out[2]=**
```text
true 2
```

### Properties and Relations

The handle returned by `getScenarioChain` matches `scene.chains.get(instance).get(id)` while the chain remains live.

**In[3]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [{
    id: 'wall',
    body: { type: 'static' },
    chains: [{ id: 'edge', vertices: [[0, 0], [1, 0], [2, 0]] }],
  }],
  instances: [{ id: 'w1', asset: 'wall' }],
});
const h = getScenarioChain(scene, 'w1', 'edge');
const raw = scene.chains.get('w1').get('edge');
assert.equal(h, raw);
console.log(h === raw);
```
**Out[3]=**
```text
true
```

### Possible Issues

Removing a scenario chain from `scene.world` causes `getScenarioChain` to throw a `RangeError` for the stale binding.

**In[4]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [{
    id: 'wall',
    body: { type: 'static' },
    chains: [{ id: 'edge', vertices: [[0, 0], [2, 0]] }],
  }],
  instances: [{ id: 'w1', asset: 'wall' }],
});
const h = getScenarioChain(scene, 'w1', 'edge');
removeChain(scene.world, h);
let stale = false;
try {
  getScenarioChain(scene, 'w1', 'edge');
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

See [`createScenario`](createScenario.md), [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md), [`addChain`](../world/addChain.md), and [`getChain`](../world/getChain.md).

[`createScenario`](createScenario.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`addChain`](../world/addChain.md) · [`getChain`](../world/getChain.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L427`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/scenario.ts#L427)

<!-- END GENERATED -->
