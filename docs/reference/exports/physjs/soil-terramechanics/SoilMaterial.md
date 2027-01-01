[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / SoilMaterial

# SoilMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soil.ts:31`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soil.ts#L31)

**Usage**

```ts
interface SoilMaterial
```

Properties of a vertical soil column.

## Import

```ts
import type { SoilMaterial } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoilMaterial
```

## Public Members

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
- Source [`functions/src/soil.ts#L31`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soil.ts#L31)

<!-- END GENERATED -->
