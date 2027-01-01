[PhysJS Reference](../../index.md) / [Continuum](index.md) / FinitePlasticElementResponse

# FinitePlasticElementResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/finite-plastic.ts:114`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/finite-plastic.ts#L114)

**Usage**

```ts
interface FinitePlasticElementResponse
```

Trial response at the center and all quadrature points of a brick or ten-node cell.

## Import

```ts
import type { FinitePlasticElementResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FinitePlasticElementResponse
```

## Public Members

<a id="member-points"></a>
- `readonly points?: readonly FinitePlasticPointResponse[]` — *Unverified: no doc comment*
<a id="member-type"></a>
- `readonly type: "hexa" | "tetra"` — *Unverified: no doc comment*
<a id="member-jacobian"></a>
- `jacobian: number` — Current/reference volume and deformation gradient.
<a id="member-deformation"></a>
- `deformation: number[][]` — *Unverified: no doc comment*
<a id="member-elasticstrain"></a>
- `elasticStrain: number[][]` — Spatial elastic logarithmic strain.
<a id="member-kirchhoff"></a>
- `kirchhoff: number[][]` — Kirchhoff, first Piola–Kirchhoff and Cauchy stress in Pa.
<a id="member-piola"></a>
- `piola: number[][]` — *Unverified: no doc comment*
<a id="member-stress"></a>
- `stress: number[][]` — *Unverified: no doc comment*
<a id="member-yieldstress"></a>
- `yieldStress: number` — Current calibrated yield stress and equivalent stress in Kirchhoff units.
<a id="member-vonmises"></a>
- `vonMises: number` — *Unverified: no doc comment*
<a id="member-cauchyvonmises"></a>
- `cauchyVonMises: number` — *Unverified: no doc comment*
<a id="member-increment"></a>
- `increment: number` — Equivalent plastic strain added in this trial.
<a id="member-druckerprager"></a>
- `druckerPrager?: DruckerPragerResponse` — *Unverified: no doc comment*
<a id="member-inverseplasticmetric"></a>
- `readonly inversePlasticMetric: readonly (readonly number[])[]` — Symmetric inverse right plastic metric Fp^-1 Fp^-T in reference axes.
<a id="member-equivalentplasticstrain"></a>
- `readonly equivalentPlasticStrain: number` — *Unverified: no doc comment*
<a id="member-deviatoricplasticwork"></a>
- `readonly deviatoricPlasticWork?: number` — Non-associated flow stores the accumulated q Δλ per reference volume in Pa.
<a id="member-capplasticstrain"></a>
- `readonly capPlasticStrain?: number` — Accumulated compressive cap plastic volumetric compaction strain (>= 0).
<a id="member-capplasticwork"></a>
- `readonly capPlasticWork?: number` — Accumulated elliptical cap plastic dissipation density in Pa.
<a id="member-tensionplasticstrain"></a>
- `readonly tensionPlasticStrain?: number` — Accumulated hydrostatic tension-cutoff plastic volumetric expansion strain (>= 0).

## See Also

[`createFinitePlastic`](createFinitePlastic.md) · [`createSparseFinitePlastic`](createSparseFinitePlastic.md) · [`FinitePlastic`](FinitePlastic.md) · [`FinitePlasticForceVolume`](FinitePlasticForceVolume.md) · [`FinitePlasticHistory`](FinitePlasticHistory.md) · [`FinitePlasticOptions`](FinitePlasticOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/finite-plastic.ts#L114`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/finite-plastic.ts#L114)

<!-- END GENERATED -->
