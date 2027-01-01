[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / SoilSample

# SoilSample

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soil.ts:94`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/soil.ts#L94)

**Usage**

```ts
interface SoilSample
```

Local measurement of the soil state.

## Import

```ts
import type { SoilSample } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoilSample
```

## Public Members

<a id="member-materialindex"></a>
- `materialIndex: number` — Index into soil.materials at the current deformed surface.
<a id="member-height"></a>
- `height: number` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `normal: number[]` — Surface normal from finite differences of deformed cell heights.
<a id="member-pressure"></a>
- `pressure: number` — *Unverified: no doc comment*
<a id="member-sinkage"></a>
- `sinkage: number` — *Unverified: no doc comment*
<a id="member-rut"></a>
- `rut: number` — *Unverified: no doc comment*
<a id="member-shear"></a>
- `shear: number[]` — Accumulated shear displacement in world axes, m.
<a id="member-mixdepth"></a>
- `mixDepth?: number` — Surface mixed-zone thickness in m (present when layerMixing is enabled).
<a id="member-composition"></a>
- `composition?: number[]` — Material volume fractions at the surface (present when layerMixing is enabled).

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`Soil`](Soil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L94`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/soil.ts#L94)

<!-- END GENERATED -->
