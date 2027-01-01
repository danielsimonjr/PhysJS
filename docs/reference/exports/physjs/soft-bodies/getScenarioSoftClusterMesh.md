[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / getScenarioSoftClusterMesh

# getScenarioSoftClusterMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soft-cluster-scenario.ts:428`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/soft-cluster-scenario.ts#L428)

**Usage**

```ts
getScenarioSoftClusterMesh(scene, cluster, id)
```

`getScenarioSoftClusterMesh(scene, cluster, id)` resolves a live `SoftClusterMesh` handle by scenario `cluster` ID and cluster-local mesh `id`, including disabled meshes, while rejecting unknown, stale, or removed clusters and meshes with a `RangeError`.

## Import

```ts
import { getScenarioSoftClusterMesh } from '@danielsimonjr/physjs';
```

## Details

- Validates that `cluster` exists in `scene.softClusters`, has an active internal scenario binding matching `cluster`, belongs to `scene.softBodies.get(binding.owner)`, and lives in `scene.world`; throws `RangeError('unknown or stale soft cluster ...')` otherwise.
- Looks up `id` in the cluster's named mesh index table and retrieves the live slot from `softClusterMeshes(cluster)`. If `id` is unknown or the mesh was removed with `removeSoftClusterMesh`, throws `RangeError('unknown or removed cluster mesh ...')`.
- Meshes disabled via `setSoftClusterMeshEnabled(mesh, false)` remain resolvable and retain `mesh.enabled === false`.
- The returned `SoftClusterMesh` can be toggled with `setSoftClusterMeshEnabled` or removed with `removeSoftClusterMesh`, and those enabled/disabled/removed states are preserved by `snapshotScenario` and `restoreScenario`.

### TypeScript signatures

```ts
function getScenarioSoftClusterMesh(scene: LoadedScenario, cluster: string, id: string): SoftClusterMesh
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createScenario, getScenarioSoftClusterMesh, removeSoftClusterMesh, setSoftClusterMeshEnabled } from '@danielsimonjr/physjs';
```

### Basic Examples

Resolve a named mesh bound to a soft-body cluster in a 2-D scenario and inspect its index and enabled state.

**In[1]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
  softBodies: [{
    id: 'bar',
    mesh: { type: 'rope', start: [0, 0], end: [2, 0], particles: 3 },
    mass: 3,
  }],
  softClusters: [{
    id: 'tip',
    body: 'bar',
    particles: [0, 1],
    meshes: [{ id: 'panel', binding: { mode: 'direct', particles: [0, 1], indices: [0, 1] } }],
  }],
});
const mesh = getScenarioSoftClusterMesh(scene, 'tip', 'panel');
assert.equal(mesh.index, 0);
assert.equal(mesh.enabled, true);
console.log(mesh.index, mesh.enabled);
```
**Out[1]=**
```text
0 true
```

### Scope

A disabled cluster mesh remains resolvable through `getScenarioSoftClusterMesh` with `enabled === false`.

**In[2]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
  softBodies: [{
    id: 'bar',
    mesh: { type: 'rope', start: [0, 0], end: [2, 0], particles: 3 },
    mass: 3,
  }],
  softClusters: [{
    id: 'c1',
    body: 'bar',
    particles: [0, 1, 2],
    meshes: [
      { id: 'front', binding: { mode: 'direct', particles: [0, 1], indices: [0, 1] } },
      { id: 'back', binding: { mode: 'direct', particles: [1, 2], indices: [0, 1] } },
    ],
  }],
});
const back = getScenarioSoftClusterMesh(scene, 'c1', 'back');
setSoftClusterMeshEnabled(back, false);
const again = getScenarioSoftClusterMesh(scene, 'c1', 'back');
assert.equal(again, back);
assert.equal(again.index, 1);
assert.equal(again.enabled, false);
console.log(again.index, again.enabled);
```
**Out[2]=**
```text
1 false
```

### Properties and Relations

Disabling a cluster mesh via `getScenarioSoftClusterMesh` survives a `snapshotScenario`/`restoreScenario` round-trip.

**In[3]:=**
```ts
import { restoreScenario, snapshotScenario } from '@danielsimonjr/physjs';
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
  softBodies: [{
    id: 'bar',
    mesh: { type: 'rope', start: [0, 0], end: [2, 0], particles: 3 },
    mass: 3,
  }],
  softClusters: [{
    id: 'c1',
    body: 'bar',
    particles: [0, 1],
    meshes: [{ id: 'm1', binding: { mode: 'direct', particles: [0, 1], indices: [0, 1] } }],
  }],
});
setSoftClusterMeshEnabled(getScenarioSoftClusterMesh(scene, 'c1', 'm1'), false);
const restored = restoreScenario(snapshotScenario(scene));
const restoredMesh = getScenarioSoftClusterMesh(restored, 'c1', 'm1');
assert.equal(restoredMesh.enabled, false);
assert.equal(restoredMesh.index, 0);
console.log(restoredMesh.index, restoredMesh.enabled);
```
**Out[3]=**
```text
0 false
```

### Possible Issues

Removing a cluster mesh with `removeSoftClusterMesh` causes subsequent `getScenarioSoftClusterMesh` lookups to throw a `RangeError`.

**In[4]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [],
  instances: [],
  softBodies: [{
    id: 'bar',
    mesh: { type: 'rope', start: [0, 0], end: [2, 0], particles: 3 },
    mass: 3,
  }],
  softClusters: [{
    id: 'c1',
    body: 'bar',
    particles: [0, 1],
    meshes: [{ id: 'm1', binding: { mode: 'direct', particles: [0, 1], indices: [0, 1] } }],
  }],
});
const mesh = getScenarioSoftClusterMesh(scene, 'c1', 'm1');
removeSoftClusterMesh(mesh);
let threw = false;
try {
  getScenarioSoftClusterMesh(scene, 'c1', 'm1');
} catch (err) {
  threw = err instanceof RangeError;
}
assert.equal(threw, true);
console.log(threw);
```
**Out[4]=**
```text
true
```

## See Also

See [`addSoftClusterMesh`](../continuum/addSoftClusterMesh.md), [`setSoftClusterMeshEnabled`](../continuum/setSoftClusterMeshEnabled.md), [`removeSoftClusterMesh`](../continuum/removeSoftClusterMesh.md), and [`createScenario`](../scenarios/createScenario.md).

[`addSoftClusterMesh`](../continuum/addSoftClusterMesh.md) · [`setSoftClusterMeshEnabled`](../continuum/setSoftClusterMeshEnabled.md) · [`removeSoftClusterMesh`](../continuum/removeSoftClusterMesh.md) · [`createScenario`](../scenarios/createScenario.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-cluster-scenario.ts#L428`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/soft-cluster-scenario.ts#L428)

<!-- END GENERATED -->
