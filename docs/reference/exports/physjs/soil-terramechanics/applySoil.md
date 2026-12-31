[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / applySoil

# applySoil

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:831`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/soil.ts#L831)

**Usage**

```ts
applySoil(world, soil, footprints, dt)
```

Apply body-local footprints in one batch, immediately before the matching 3D world step.

## Import

```ts
import { applySoil } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applySoil(world: World, soil: Soil, footprints: readonly SoilLoad[], dt: number): SoilContact[]
```

## See Also

[`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`Soil`](Soil.md) · [`SoilContact`](SoilContact.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L831`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/soil.ts#L831)

<!-- END GENERATED -->
