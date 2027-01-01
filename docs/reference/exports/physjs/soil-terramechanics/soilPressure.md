[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / soilPressure

# soilPressure

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:394`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soil.ts#L394)

**Usage**

```ts
soilPressure(soil, depth, width, rut, verticalVelocity, materialIndex)
```

Pressure in Pa for one homogeneous material at total depth below the initial surface. Upward velocity unloads the soil.

## Import

```ts
import { soilPressure } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function soilPressure(soil: Soil, depth: number, width: number, rut?: number, verticalVelocity?: number, materialIndex?: number): number
```

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`Soil`](Soil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L394`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soil.ts#L394)

<!-- END GENERATED -->
