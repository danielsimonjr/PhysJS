[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseStructureModes

# sparseStructureModes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/sparse-modes.ts:247`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/sparse-modes.ts#L247)

**Usage**

```ts
sparseStructureModes(s, count, options?)
```

Lowest undamped modes of K φ = ω² M φ by locally optimal block preconditioned conjugate gradients.

## Import

```ts
import { sparseStructureModes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sparseStructureModes(s: SparseStructure, count: number, options?: SparseModeOptions): { modes: StructuralMode[]; report: SparseModeReport; }
```

## See Also

[`SparseModeError`](SparseModeError.md) · [`SparseModeOptions`](SparseModeOptions.md) · [`SparseModeReport`](SparseModeReport.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/sparse-modes.ts#L247`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/sparse-modes.ts#L247)

<!-- END GENERATED -->
