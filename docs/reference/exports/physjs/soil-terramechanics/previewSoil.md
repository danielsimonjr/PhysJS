[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / previewSoil

# previewSoil

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:907`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soil.ts#L907)

**Usage**

```ts
previewSoil(world, soil, footprints, dt)
```

Evaluate a hypothetical body-local batch without modifying the terrain or world.

## Import

```ts
import { previewSoil } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function previewSoil(world: World, soil: Soil, footprints: readonly SoilLoad[], dt: number): SoilContact[]
```

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`Soil`](Soil.md) · [`soilComposition`](soilComposition.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L907`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soil.ts#L907)

<!-- END GENERATED -->
