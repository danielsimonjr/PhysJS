[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / stepSoil

# stepSoil

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:861`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soil.ts#L861)

**Usage**

```ts
stepSoil(soil, footprints, dt)
```

Advance one batch of prescribed rectangular footprints. Pass [] to unload the grid.

## Import

```ts
import { stepSoil } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepSoil(soil: Soil, footprints: readonly PrescribedFootprint[], dt: number): SoilContact[]
```

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`Soil`](Soil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L861`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soil.ts#L861)

<!-- END GENERATED -->
