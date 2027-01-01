[PhysJS Reference](../../index.md) / [Continuum](index.md) / softClusterFrame

# softClusterFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster-frame.ts:120`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cluster-frame.ts#L120)

**Usage**

```ts
softClusterFrame(cluster)
```

Pose and instantaneous velocity of the best-fitting cluster frame. A collapsed or underdetermined rotation yields null angular quantities.

## Import

```ts
import { softClusterFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function softClusterFrame(cluster: SoftCluster): { position: number[]; velocity: number[]; rotation: number[] | null; angularVelocity: number[] | null; }
```

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`addSoftBody`](addSoftBody.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster-frame.ts#L120`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-cluster-frame.ts#L120)

<!-- END GENERATED -->
