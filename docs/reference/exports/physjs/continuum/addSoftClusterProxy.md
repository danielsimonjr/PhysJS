[PhysJS Reference](../../index.md) / [Continuum](index.md) / addSoftClusterProxy

# addSoftClusterProxy

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster-proxy.ts:117`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cluster-proxy.ts#L117)

**Usage**

```ts
addSoftClusterProxy(cluster)
```

Add a massless world handle for the cluster. Advance its lattice with the soft stepper.

## Import

```ts
import { addSoftClusterProxy } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function addSoftClusterProxy(cluster: SoftCluster): BodyHandle
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addSoftBody, addSoftCluster, addSoftClusterProxy, createWorld, getSoftClusterProxy, hasBody, removeSoftCluster } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a proxy and retrieve its body handle from the cluster.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addSoftBody(world, { positions: [[0, 0], [2, 0], [4, 0]] });
const cluster = addSoftCluster(body, [0, 1]);

const handle = addSoftClusterProxy(cluster);
const registered = getSoftClusterProxy(cluster) === handle;
assert.equal(registered, true);
console.log(registered);
```
**Out[1]=**
```text
true
```

### Scope

A second proxy request fails while the first proxy exists.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addSoftBody(world, { positions: [[0, 0], [2, 0], [4, 0]] });
const cluster = addSoftCluster(body, [0, 1]);

const first = addSoftClusterProxy(cluster);
assert.throws(() => addSoftClusterProxy(cluster));
const retained = getSoftClusterProxy(cluster) === first;
assert.equal(retained, true);
console.log(retained);
```
**Out[2]=**
```text
true
```

### Properties and Relations

Removing the cluster also removes its proxy body from the world.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addSoftBody(world, { positions: [[0, 0], [2, 0], [4, 0]] });
const cluster = addSoftCluster(body, [0, 1]);

const handle = addSoftClusterProxy(cluster);
assert.equal(getSoftClusterProxy(cluster), handle);
assert.equal(hasBody(world, handle), true);
assert.equal(removeSoftCluster(cluster), true);
assert.equal(getSoftClusterProxy(cluster), undefined);
const bodyExists = hasBody(world, handle);
assert.equal(bodyExists, false);
console.log(bodyExists);
```
**Out[3]=**
```text
false
```

## See Also

[`addSoftCluster`](addSoftCluster.md) · [`getSoftClusterProxy`](getSoftClusterProxy.md) · [`removeSoftClusterProxy`](removeSoftClusterProxy.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster-proxy.ts#L117`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cluster-proxy.ts#L117)

<!-- END GENERATED -->
