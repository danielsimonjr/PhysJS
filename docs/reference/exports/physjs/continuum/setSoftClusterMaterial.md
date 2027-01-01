[PhysJS Reference](../../index.md) / [Continuum](index.md) / setSoftClusterMaterial

# setSoftClusterMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster.ts:147`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-cluster.ts#L147)

**Usage**

```ts
setSoftClusterMaterial(cluster, patch)
```

Apply a persistent edit to the included cells and edges. Later patches replace only the supplied properties. Removing the cluster keeps the edits.

## Import

```ts
import { setSoftClusterMaterial } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setSoftClusterMaterial(cluster: SoftCluster, patch: SoftClusterMaterial): void
```

## See Also

[`addSoftCluster`](addSoftCluster.md) · [`addSoftClusterMesh`](addSoftClusterMesh.md) · [`getSoftClusterShapeMatching`](getSoftClusterShapeMatching.md) · [`isSoftClusterLive`](isSoftClusterLive.md) · [`removeSoftCluster`](removeSoftCluster.md) · [`removeSoftClusterMesh`](removeSoftClusterMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster.ts#L147`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-cluster.ts#L147)

<!-- END GENERATED -->
