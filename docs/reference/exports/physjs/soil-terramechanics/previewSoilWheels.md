[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / previewSoilWheels

# previewSoilWheels

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:875`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/soil.ts#L875)

**Usage**

```ts
previewSoilWheels(soil, wheels, dt)
```

Evaluate one complete batch of rotating cylinder treads without advancing the grid.

## Import

```ts
import { previewSoilWheels } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function previewSoilWheels(soil: Soil, wheels: readonly SoilWheel[], dt: number): SoilContact[]
```

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`Soil`](Soil.md) · [`soilComposition`](soilComposition.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L875`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/soil.ts#L875)

<!-- END GENERATED -->
