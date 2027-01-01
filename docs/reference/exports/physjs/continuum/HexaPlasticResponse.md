[PhysJS Reference](../../index.md) / [Continuum](index.md) / HexaPlasticResponse

# HexaPlasticResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:132`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/plastic.ts#L132)

**Usage**

```ts
interface HexaPlasticResponse
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { HexaPlasticResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HexaPlasticResponse
```

## Public Members

<a id="member-type"></a>
- `type: "hexa"` — *Unverified: no doc comment*
<a id="member-plasticstrain"></a>
- `plasticStrain: number[][]` — *Unverified: no doc comment*
<a id="member-equivalentplasticstrain"></a>
- `equivalentPlasticStrain: number` — *Unverified: no doc comment*
<a id="member-deviatoricplasticwork"></a>
- `readonly deviatoricPlasticWork?: number` — Non-associated flow stores the accumulated q Δλ per reference volume in Pa.
<a id="member-capplasticstrain"></a>
- `readonly capPlasticStrain?: number` — Accumulated compressive cap plastic volumetric compaction strain (>= 0).
<a id="member-capplasticwork"></a>
- `readonly capPlasticWork?: number` — Accumulated elliptical cap plastic dissipation density in Pa.
<a id="member-tensionplasticstrain"></a>
- `readonly tensionPlasticStrain?: number` — Accumulated hydrostatic tension-cutoff plastic volumetric expansion strain (>= 0).
<a id="member-yieldstress"></a>
- `yieldStress: number` — Updated yield stress and equivalent stress in Pa.
<a id="member-vonmises"></a>
- `vonMises: number` — *Unverified: no doc comment*
<a id="member-increment"></a>
- `increment: number` — Increase of equivalent plastic strain during this trial.
<a id="member-druckerprager"></a>
- `druckerPrager?: DruckerPragerResponse` — *Unverified: no doc comment*
<a id="member-strain"></a>
- `strain: number[][]` — *Unverified: no doc comment*
<a id="member-elasticstrain"></a>
- `elasticStrain: number[][]` — *Unverified: no doc comment*
<a id="member-stress"></a>
- `stress: number[][]` — *Unverified: no doc comment*

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md) · [`PlasticHistory`](PlasticHistory.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L132`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/plastic.ts#L132)

<!-- END GENERATED -->
