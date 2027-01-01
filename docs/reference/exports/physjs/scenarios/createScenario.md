[PhysJS Reference](../../index.md) / [Scenarios](index.md) / createScenario

# createScenario

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:840`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/scenario.ts#L840)

**Usage**

```ts
createScenario(scenario)
```

`createScenario(scenario)` validates a declarative version-1 `Scenario` object, normalizes typed array vectors into plain JSON-portable copies, and instantiates a fresh `World` and all named bodies, chains, voxel grids, joints, controllers, hydraulics, shell tires, soft bodies, skins, clusters, soils, fluid coupling, and reduced mechanisms into a `LoadedScenario`.

## Import

```ts
import { createScenario } from '@danielsimonjr/physjs';
```

## Details

- Requires `scenario.version === 1` (throws `RangeError` otherwise), rejects unknown keys on the root object, assets, instances, and sub-records, and rejects `initialBodyCapacity` inside `scenario.world` with a `TypeError`.
- Runs a portable JSON clone (`JSON.parse(JSON.stringify(scenario, portable))`) first: typed arrays (`Float64Array`, `Float32Array`, etc., excluding `DataView`) are converted to plain number arrays, `Float32Array` cell skin vertices automatically gain `precision: 'float32'`, and `null`, `undefined`, or non-finite numbers throw a `TypeError`. Mutating the caller's input after `createScenario` does not affect `scene.scenario`.
- Validates every declared asset (including unused assets) on a scratch world before instantiating `instances`. Instance `position`, `rotation` (`[angle]` in radians in 2-D, `[w, x, y, z]` unit quaternions in 3-D), `linearVelocity`, `angularVelocity`, `axisLocks`, `persistentLoad`, `kinematicTarget`, `additionalMass`, and `solver` override asset defaults.
- Returns a `LoadedScenario` containing `world`, named handle maps (`bodies`, `chains`, `voxelGrids`, `joints`, `controllers`, `hydraulics`, `shellTires`, `softBodies`, `softSkins`, `softClusters`, `softClusterJoints`, `soils`), optional `hydraulicRail`, `fluid`, and `reduced`, and the normalized `scenario` document.

### TypeScript signatures

```ts
function createScenario(scenario: Scenario): LoadedScenario
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createScenario, getPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Instantiate a 2-D scenario with a reusable box asset, a static ground, and a falling dynamic instance.

**In[1]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, -10] },
  assets: [
    { id: 'groundAsset', body: { type: 'static' }, colliders: [{ shape: { type: 'rectangle', halfExtents: [10, 0.5] }, density: 1 }] },
    { id: 'crateAsset', body: { type: 'dynamic', mass: 2 }, colliders: [{ shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 }] },
  ],
  instances: [
    { id: 'ground', asset: 'groundAsset', position: [0, 0] },
    { id: 'crate', asset: 'crateAsset', position: [0, 5] },
  ],
});
assert.equal(scene.bodies.size, 2);
step(scene.world, 0.1);
const pos = getPosition(scene.world, scene.bodies.get('crate'));
assert.ok(Math.abs(pos[1] - 4.9) < 1e-12);
console.log(scene.bodies.size, Number(pos[1].toFixed(4)));
```
**Out[1]=**
```text
2 4.9
```

### Scope

Create a 3-D scenario using typed-array vectors, a `[w, x, y, z]` unit quaternion rotation, and a named distance joint between instances.

**In[2]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 3, gravity: [0, -9.81, 0] },
  assets: [
    { id: 'anchor', body: { type: 'static' } },
    { id: 'bob', body: { type: 'dynamic', mass: 1 } },
  ],
  instances: [
    { id: 'pivot', asset: 'anchor', position: new Float64Array([0, 4, 0]) },
    { id: 'weight', asset: 'bob', position: new Float64Array([2, 4, 0]), rotation: [Math.SQRT1_2, 0, Math.SQRT1_2, 0] },
  ],
  joints: [
    { id: 'rod', type: 'distance', bodyA: 'pivot', bodyB: 'weight', anchorA: [0, 4, 0], anchorB: [2, 4, 0], restLength: 2 },
  ],
});
assert.equal(scene.joints.size, 1);
assert.ok(Array.isArray(scene.scenario.instances[0].position));
assert.deepEqual(scene.scenario.instances[0].position, [0, 4, 0]);
assert.equal(scene.bodies.size, 2);
console.log(scene.bodies.size, scene.joints.size, scene.scenario.instances[0].position);
```
**Out[2]=**
```text
2 1 [0,4,0]
```

### Properties and Relations

`createScenario` retains an independent normalized copy of the scenario document, isolated from later caller mutations.

**In[3]:=**
```ts
const spec = {
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [{ id: 'puck', body: { type: 'dynamic', mass: 1 } }],
  instances: [{ id: 'p1', asset: 'puck', position: [1, 2] }],
};
const scene = createScenario(spec);
spec.instances[0].position[0] = 99;
assert.deepEqual(scene.scenario.instances[0].position, [1, 2]);
assert.deepEqual(getPosition(scene.world, scene.bodies.get('p1')), [1, 2]);
console.log(scene.scenario.instances[0].position, getPosition(scene.world, scene.bodies.get('p1')));
```
**Out[3]=**
```text
[1,2] [1,2]
```

### Possible Issues

An unsupported `version` throws a `RangeError`, and a non-finite value throws a `TypeError`.

**In[4]:=**
```ts
let badVersion = false;
let nonFinite = false;
try {
  createScenario({ version: 2, world: { dims: 2 }, assets: [], instances: [] });
} catch (err) {
  badVersion = err instanceof RangeError;
}
try {
  createScenario({
    version: 1,
    world: { dims: 2, gravity: [0, Number.NaN] },
    assets: [],
    instances: [],
  });
} catch (err) {
  nonFinite = err instanceof TypeError;
}
assert.equal(badVersion, true);
assert.equal(nonFinite, true);
console.log(badVersion, nonFinite);
```
**Out[4]=**
```text
true true
```

## See Also

See [`loadScenario`](loadScenario.md) to parse JSON/YAML strings, [`serializeScenario`](serializeScenario.md) to encode validated scenarios, and [`snapshotScenario`](snapshotScenario.md) for runtime checkpoints.

[`loadScenario`](loadScenario.md) · [`serializeScenario`](serializeScenario.md) · [`snapshotScenario`](snapshotScenario.md) · [`restoreScenario`](restoreScenario.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L840`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/scenario.ts#L840)

<!-- END GENERATED -->
