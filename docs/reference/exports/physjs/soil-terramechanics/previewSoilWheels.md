[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / previewSoilWheels

# previewSoilWheels

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:780`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/soil.ts#L780)

**Usage**

```ts
previewSoilWheels(soil, wheels, dt)
```

Evaluate one complete batch of rotating cylinder treads without advancing the grid.

## Import

```ts
import { previewSoilWheels } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function previewSoilWheels(soil: Soil, wheels: readonly SoilWheel[], dt: number): SoilContact[]
```

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`Soil`](Soil.md) · [`SoilContact`](SoilContact.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L780`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/soil.ts#L780)

<!-- END GENERATED -->
