[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / Soil

# Soil

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soil.ts:68`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/soil.ts#L68)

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
<a id="member-active"></a>
- `readonly active: Set<number>` — Indices touched by the last footprint batch.
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`SoilContact`](SoilContact.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L68`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/soil.ts#L68)

<!-- END GENERATED -->
