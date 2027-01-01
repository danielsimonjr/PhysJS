[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / Soil

# Soil

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soil.ts:73`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L73)

**Usage**

```ts
interface Soil
```

Current state of the deformable terrain.

## Import

```ts
import type { Soil } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Soil
```

## Public Members

<a id="member-options"></a>
- `readonly options: SoilOptions` — *Unverified: no doc comment*
<a id="member-materials"></a>
- `readonly materials: readonly SoilMaterial[]` — Validated material palette, with the base soil at index zero.
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — Absolute reference elevations including transported material, total sinkage and permanent rut depth, in m.
<a id="member-sinkage"></a>
- `readonly sinkage: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-rut"></a>
- `readonly rut: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-pressure"></a>
- `readonly pressure: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-shear"></a>
- `readonly shear: Float64Array<ArrayBufferLike>` — One signed X,Z pair of shear displacements per cell.
<a id="member-mixdepth"></a>
- `readonly mixDepth?: Float64Array<ArrayBufferLike>` — Active surface mixed-zone thickness per cell in m (present when layerMixing is enabled).
<a id="member-composition"></a>
- `readonly composition?: Float64Array<ArrayBufferLike>` — Row-major per-cell material volume fractions (length count * materials.length, present when layerMixing is enabled).
<a id="member-active"></a>
- `readonly active: Set<number>` — Indices touched by the last footprint batch.
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`soilComposition`](soilComposition.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L73`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L73)

<!-- END GENERATED -->
