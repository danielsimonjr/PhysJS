[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / SoilMixingOptions

# SoilMixingOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soil-layers.ts:7`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/soil-layers.ts#L7)

**Usage**

```ts
interface SoilMixingOptions
```

Controls for vertical inter-layer mixing and horizontal spoil composition transport.

## Import

```ts
import type { SoilMixingOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoilMixingOptions
```

## Public Members

<a id="member-shearmixingfactor"></a>
- `readonly shearMixingFactor?: number` — Additional vertical disturbance depth per unit of horizontal shear displacement (>= 0). Default 0.5.
<a id="member-initialdepth"></a>
- `readonly initialDepth?: number` — Minimum initial active mixed zone thickness at the surface in m (>= 0). Default 0.02.
<a id="member-maxdepth"></a>
- `readonly maxDepth?: number` — Maximum active mixed zone thickness in m (> 0). Defaults to Infinity.

## See Also

[`SoilLayer`](SoilLayer.md) · [`applySoil`](applySoil.md) · [`BulldozingOptions`](BulldozingOptions.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil-layers.ts#L7`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/soil-layers.ts#L7)

<!-- END GENERATED -->
