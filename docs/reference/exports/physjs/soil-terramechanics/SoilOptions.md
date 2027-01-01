[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / SoilOptions

# SoilOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soil.ts:48`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soil.ts#L48)

**Usage**

```ts
interface SoilOptions
```

Soil grid and material settings.

## Import

```ts
import type { SoilOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoilOptions
```

## Public Members

<a id="member-bulldozing"></a>
- `readonly bulldozing?: BulldozingOptions` — Optional deposition at the edges of ruts, followed by local slope relaxation.
<a id="member-origin"></a>
- `readonly origin: readonly number[]` — Minimum X, reference surface Y, minimum Z in m.
<a id="member-columns"></a>
- `readonly columns: number` — *Unverified: no doc comment*
<a id="member-rows"></a>
- `readonly rows: number` — *Unverified: no doc comment*
<a id="member-cellsize"></a>
- `readonly cellSize: number` — *Unverified: no doc comment*
<a id="member-samplesperaxis"></a>
- `readonly samplesPerAxis?: number` — Collider and wheel rays along each horizontal axis of one cell, 1–8. Defaults to 1.
<a id="member-heights"></a>
- `readonly heights?: readonly number[]` — Initial elevations relative to origin Y, in row-major order with X fastest.
<a id="member-materials"></a>
- `readonly materials?: readonly Partial<SoilMaterial>[]` — Additional materials. Each entry inherits unspecified properties from the base soil.
<a id="member-materialindices"></a>
- `readonly materialIndices?: readonly number[]` — Row-major palette indices. Zero selects the base soil, one the first override.
<a id="member-layers"></a>
- `readonly layers?: readonly SoilLayer[]` — Boundaries ordered by increasing depth below each reference elevation.
<a id="member-layerresponse"></a>
- `readonly layerResponse?: "local" | "integrated"` — Accumulate material increments, or use the hit material at total depth. Default integrated.
<a id="member-layermixing"></a>
- `readonly layerMixing?: SoilMixingOptions` — Optional vertical inter-layer mixing and conservative spoil composition transport.
<a id="member-bekkerkc"></a>
- `readonly bekkerKc: number` — Bekker moduli. Pressure = (Kc / width + Kphi) * sinkage ** exponent.
<a id="member-bekkerkphi"></a>
- `readonly bekkerKphi: number` — *Unverified: no doc comment*
<a id="member-exponent"></a>
- `readonly exponent: number` — *Unverified: no doc comment*
<a id="member-elasticstiffness"></a>
- `readonly elasticStiffness: number` — Unloading stiffness in Pa/m.
<a id="member-damping"></a>
- `readonly damping?: number` — Optional vertical dashpot in Pa s/m.
<a id="member-cohesion"></a>
- `readonly cohesion: number` — Mohr–Coulomb cohesion in Pa and friction angle in radians.
<a id="member-frictionangle"></a>
- `readonly frictionAngle: number` — *Unverified: no doc comment*
<a id="member-shearlength"></a>
- `readonly shearLength: number` — Janosi–Hanamoto shear displacement scale in m.

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`Soil`](Soil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L48`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soil.ts#L48)

<!-- END GENERATED -->
