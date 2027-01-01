[PhysJS Reference](../../index.md) / [Continuum](index.md) / softClusterFrame

# softClusterFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster-frame.ts:120`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/soft-cluster-frame.ts#L120)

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
function softClusterFrame(cluster: SoftCluster): { position: number[]; velocity: number[]; rotation: any; angularVelocity: number[]; }
```

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`addSoftBody`](addSoftBody.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster-frame.ts#L120`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/soft-cluster-frame.ts#L120)

<!-- END GENERATED -->
