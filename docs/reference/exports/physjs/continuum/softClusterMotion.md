[PhysJS Reference](../../index.md) / [Continuum](index.md) / softClusterMotion

# softClusterMotion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster-load.ts:67`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-cluster-load.ts#L67)

**Usage**

```ts
softClusterMotion(cluster)
```

Instantaneous motion and world inertia of unpinned particles. Returns null for a fully pinned group.

## Import

```ts
import { softClusterMotion } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function softClusterMotion(cluster: SoftCluster): { mass: number; position: number[]; velocity: number[]; angularVelocity: number[]; worldInertia: number[][]; worldInverseInertia: number[][]; }
```

## See Also

[`applySoftClusterAngularImpulse`](applySoftClusterAngularImpulse.md) · [`applySoftClusterForce`](applySoftClusterForce.md) · [`applySoftClusterImpulse`](applySoftClusterImpulse.md) · [`applySoftClusterTorque`](applySoftClusterTorque.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster-load.ts#L67`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-cluster-load.ts#L67)

<!-- END GENERATED -->
