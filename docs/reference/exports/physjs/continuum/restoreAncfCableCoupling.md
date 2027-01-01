[PhysJS Reference](../../index.md) / [Continuum](index.md) / restoreAncfCableCoupling

# restoreAncfCableCoupling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable-snapshot.ts:123`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-cable-snapshot.ts#L123)

**Usage**

```ts
restoreAncfCableCoupling(world, cable, bytes)
```

Restore a trusted local checkpoint atomically on a compatible World and reference cable. Switching dense/sparse storage is supported.

## Import

```ts
import { restoreAncfCableCoupling } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function restoreAncfCableCoupling(world: World, cable: Cable, bytes: ArrayBuffer | Uint8Array): AncfCableCoupling
```

## See Also

[`snapshotAncfCableCoupling`](snapshotAncfCableCoupling.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable-snapshot.ts#L123`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-cable-snapshot.ts#L123)

<!-- END GENERATED -->
