[PhysJS Reference](../../index.md) / [Continuum](index.md) / fractureSoftCell

# fractureSoftCell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-fracture.ts:248`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-fracture.ts#L248)

**Usage**

```ts
fractureSoftCell(s, seed, options?)
```

Request one tensile fracture at an intact simplex between steps. A missing tensile direction or feasible shared face leaves the mesh intact. Unlike a blade cut, the deformed seed determines the plane.

## Import

```ts
import { fractureSoftCell } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function fractureSoftCell(s: SoftBody, seed: number, options?: SoftFractureOptions): SoftCellSplit | null
```

## See Also

[`SoftFractureOptions`](SoftFractureOptions.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-fracture.ts#L248`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/soft-fracture.ts#L248)

<!-- END GENERATED -->
