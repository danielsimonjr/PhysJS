[PhysJS Reference](../../index.md) / [Continuum](index.md) / addSoftCluster

# addSoftCluster

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster.ts:89`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cluster.ts#L89)

**Usage**

```ts
addSoftCluster(body, selection, frame?)
```

A cluster adds no mass. Shape matching is optional. Different clusters can share particles.

## Import

```ts
import { addSoftCluster } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function addSoftCluster(body: SoftBody, selection: NumericInput, frame?: 'fit' | 'cell'): SoftCluster
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addSoftBody, addSoftCluster, createWorld } from '@danielsimonjr/physjs';
```

### Basic Examples

Group two particles and read the cluster mass and its mass-weighted rest origin.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addSoftBody(world, { positions: [[0, 0], [4, 0]], masses: [1, 3] });

const cluster = addSoftCluster(body, [0, 1]);
const result = { mass: cluster.mass, origin: Array.from(cluster.origin) };
assert.deepEqual(result, { mass: 4, origin: [3, 0] });
console.log(JSON.stringify(result));
```
**Out[1]=**
```text
{"mass":4,"origin":[3,0]}
```

### Scope

Repeat a particle index in the selection. The cluster counts its mass once.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addSoftBody(world, { positions: [[0, 0], [4, 0]], masses: [1, 3] });

const cluster = addSoftCluster(body, [0, 1, 0]);
const result = { particles: Array.from(cluster.particles), mass: cluster.mass };
assert.deepEqual(result, { particles: [0, 1], mass: 4 });
console.log(JSON.stringify(result));
```
**Out[2]=**
```text
{"particles":[0,1],"mass":4}
```

### Properties and Relations

Two clusters can share a particle. Each cluster uses its own selection for the mass calculation.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addSoftBody(world, { positions: [[0, 0], [4, 0]], masses: [1, 3] });

const pair = addSoftCluster(body, [0, 1]);
const subset = addSoftCluster(body, [1]);
const masses = [pair.mass, subset.mass];
assert.deepEqual(masses, [4, 3]);
console.log(JSON.stringify(masses));
```
**Out[3]=**
```text
[4,3]
```

## See Also

[`addSoftClusterMesh`](addSoftClusterMesh.md) · [`getSoftClusterShapeMatching`](getSoftClusterShapeMatching.md) · [`isSoftClusterLive`](isSoftClusterLive.md) · [`removeSoftCluster`](removeSoftCluster.md) · [`removeSoftClusterMesh`](removeSoftClusterMesh.md) · [`setSoftClusterMaterial`](setSoftClusterMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster.ts#L89`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cluster.ts#L89)

<!-- END GENERATED -->
