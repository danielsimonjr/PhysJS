[PhysJS Reference](../../index.md) / [Continuum](index.md) / addSoftClusterMesh

# addSoftClusterMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster.ts:242`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cluster.ts#L242)

**Usage**

```ts
addSoftClusterMesh(cluster, binding, options?)
```

Bind in cluster-local rest coordinates. Direct bindings use parent particle IDs.

## Import

```ts
import { addSoftClusterMesh } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function addSoftClusterMesh(cluster: SoftCluster, binding: SoftSkinOptions | DirectSkinOptions, options?: SoftClusterMeshOptions): SoftClusterMesh
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addSoftBody, addSoftCluster, addSoftClusterMesh, createWorld, softClusterMeshes, updateSoftSkin } from '@danielsimonjr/physjs';
```

### Basic Examples

Register a collision segment with one vertex on each selected particle.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addSoftBody(world, { positions: [[0, 0], [2, 0], [4, 0]] });
const cluster = addSoftCluster(body, [0, 1]);

const binding = { mode: 'direct' as const, particles: [0, 1], indices: [0, 1] };

const registered = addSoftClusterMesh(cluster, binding);
const meshes = softClusterMeshes(cluster);
assert.equal(meshes.length, 1);
assert.equal(meshes[0], registered);
console.log(meshes.length);
```
**Out[1]=**
```text
1
```

### Scope

A direct binding must use particles in the cluster.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addSoftBody(world, { positions: [[0, 0], [2, 0], [4, 0]] });
const cluster = addSoftCluster(body, [0, 1]);

assert.throws(() => addSoftClusterMesh(cluster, {
  mode: 'direct', particles: [0, 2], indices: [0, 1],
}));
assert.equal(softClusterMeshes(cluster).length, 0);
console.log(softClusterMeshes(cluster).length);
```
**Out[2]=**
```text
0
```

### Properties and Relations

A direct binding and a nearest binding give the same world positions here. Nearest vertices use rest coordinates relative to the cluster origin at [1, 0].

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addSoftBody(world, { positions: [[0, 0], [2, 0], [4, 0]] });
const cluster = addSoftCluster(body, [0, 1]);

const binding = { mode: 'direct' as const, particles: [0, 1], indices: [0, 1] };

assert.deepEqual(Array.from(cluster.origin), [1, 0]);
const onParticles = addSoftClusterMesh(cluster, binding);
const nearest = addSoftClusterMesh(cluster, {
  mode: 'nearest', vertices: [-1, 0, 1, 0], indices: [0, 1],
});
const positions = [onParticles, nearest].map(({ skin }) =>
  Array.from(updateSoftSkin(skin).positions),
);
assert.deepEqual(positions, [[0, 0, 2, 0], [0, 0, 2, 0]]);
console.log(JSON.stringify(positions));
```
**Out[3]=**
```text
[[0,0,2,0],[0,0,2,0]]
```

## See Also

[`addSoftCluster`](addSoftCluster.md) · [`getSoftClusterShapeMatching`](getSoftClusterShapeMatching.md) · [`isSoftClusterLive`](isSoftClusterLive.md) · [`removeSoftCluster`](removeSoftCluster.md) · [`removeSoftClusterMesh`](removeSoftClusterMesh.md) · [`setSoftClusterMaterial`](setSoftClusterMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster.ts#L242`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cluster.ts#L242)

<!-- END GENERATED -->
