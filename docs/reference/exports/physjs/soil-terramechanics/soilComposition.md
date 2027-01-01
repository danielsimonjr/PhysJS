[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / soilComposition

# soilComposition

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:351`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/soil.ts#L351)

**Usage**

```ts
soilComposition(soil, x, z)
```

Material volume fractions at `(x, z)` in palette order, or `undefined` outside the grid.

## Import

```ts
import { soilComposition } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function soilComposition(soil: Soil, x: number, z: number): number[] | undefined
```

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`Soil`](Soil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L351`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/soil.ts#L351)

<!-- END GENERATED -->
