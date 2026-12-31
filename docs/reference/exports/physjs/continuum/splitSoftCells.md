[PhysJS Reference](../../index.md) / [Continuum](index.md) / splitSoftCells

# splitSoftCells

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cell-split.ts:197`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/soft-cell-split.ts#L197)

**Usage**

```ts
splitSoftCells(s, blade)
```

Separate an intact triangle or tetrahedron mesh along existing faces. The blade must cross the links between cell centres on opposite sides throughout a connected piece. No material is deleted. A seam containing a pinned or attached particle is left intact.

## Import

```ts
import { splitSoftCells } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function splitSoftCells(s: SoftBody, blade: readonly NumericInput[]): SoftCellSplit | null
```

## See Also

[`SoftCellSplit`](SoftCellSplit.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cell-split.ts#L197`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/soft-cell-split.ts#L197)

<!-- END GENERATED -->
