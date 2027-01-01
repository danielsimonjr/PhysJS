[PhysJS Reference](../../index.md) / [Continuum](index.md) / softClusterReaction

# softClusterReaction

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster.ts:342`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-cluster.ts#L342)

**Usage**

```ts
softClusterReaction(report, cluster, about)
```

Resultant collision impulse and moment about a world point, including support reactions.

## Import

```ts
import { softClusterReaction } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function softClusterReaction(report: SoftStepReport, cluster: number, about: NumericInput): { impulse: number[]; angularImpulse: number[]; }
```

## See Also

[`addSoftCluster`](addSoftCluster.md) · [`addSoftClusterMesh`](addSoftClusterMesh.md) · [`getSoftClusterShapeMatching`](getSoftClusterShapeMatching.md) · [`isSoftClusterLive`](isSoftClusterLive.md) · [`removeSoftCluster`](removeSoftCluster.md) · [`removeSoftClusterMesh`](removeSoftClusterMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster.ts#L342`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-cluster.ts#L342)

<!-- END GENERATED -->
