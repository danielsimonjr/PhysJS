[PhysJS Reference](../../index.md) / [Continuum](index.md) / separateSoftPieces

# separateSoftPieces

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-pieces.ts:86`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/soft-pieces.ts#L86)

**Usage**

```ts
separateSoftPieces(s)
```

Transfer disconnected components to independent owners between steps. Keep the heaviest component on the original object, breaking ties by lowest old particle index. No world handles are allocated or retired. A connected body returns an empty array. For a named scenario, use separateScenarioSoftBody so checkpoints know the new names.

## Import

```ts
import { separateSoftPieces } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function separateSoftPieces(s: SoftBody): SoftPiece[]
```

## See Also

[`SoftPiece`](SoftPiece.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-pieces.ts#L86`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/soft-pieces.ts#L86)

<!-- END GENERATED -->
