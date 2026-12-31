[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / stepSoilWheels

# stepSoilWheels

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:794`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/soil.ts#L794)

**Usage**

```ts
stepSoilWheels(soil, wheels, dt, validate)
```

Advance the terrain once for all rotating cylinder treads. An optional validator may reject the loads by throwing before the grid commits. It must leave the contacts and soil unchanged.

## Import

```ts
import { stepSoilWheels } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepSoilWheels(soil: Soil, wheels: readonly SoilWheel[], dt: number, validate?: (contacts: readonly SoilContact[]) => void): SoilContact[]
```

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`Soil`](Soil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L794`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/soil.ts#L794)

<!-- END GENERATED -->
