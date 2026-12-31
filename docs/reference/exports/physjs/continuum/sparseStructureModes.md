[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseStructureModes

# sparseStructureModes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/sparse-modes.ts:247`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/sparse-modes.ts#L247)

**Usage**

```ts
sparseStructureModes(s, count, options)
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
- Source [`functions/src/continuum/sparse-modes.ts#L247`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/sparse-modes.ts#L247)

<!-- END GENERATED -->
