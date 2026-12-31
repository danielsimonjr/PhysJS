[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / stepSoil

# stepSoil

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:766`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/soil.ts#L766)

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
- Source [`functions/src/soil.ts#L766`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/soil.ts#L766)

<!-- END GENERATED -->
