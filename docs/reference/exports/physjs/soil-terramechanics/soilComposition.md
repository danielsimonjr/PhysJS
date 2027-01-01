[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / soilComposition

# soilComposition

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:351`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/soil.ts#L351)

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
- Source [`functions/src/soil.ts#L351`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/soil.ts#L351)

<!-- END GENERATED -->
