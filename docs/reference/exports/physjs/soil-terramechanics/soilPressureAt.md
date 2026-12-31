[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / soilPressureAt

# soilPressureAt

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:321`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/soil.ts#L321)

**Usage**

```ts
soilPressureAt(soil, x, z, depth, width, verticalVelocity)
```

Pressure in Pa under a trial tool at column (x,z), using its layers and rut.

## Import

```ts
import { soilPressureAt } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function soilPressureAt(soil: Soil, x: number, z: number, depth: number, width: number, verticalVelocity?: number): number | undefined
```

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`Soil`](Soil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L321`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/soil.ts#L321)

<!-- END GENERATED -->
