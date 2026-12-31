[PhysJS Reference](../../index.md) / [Continuum](index.md) / TetraPlasticResponse

# TetraPlasticResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:119`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/plastic.ts#L119)

**Usage**

```ts
interface TetraPlasticResponse
```

Trial stress and history at one tetrahedral material point.

## Import

```ts
import type { TetraPlasticResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TetraPlasticResponse
```

## Public Members

<a id="member-strain"></a>
- `strain: number[][]` — *Unverified: no doc comment*
<a id="member-elasticstrain"></a>
- `elasticStrain: number[][]` — *Unverified: no doc comment*
<a id="member-stress"></a>
- `stress: number[][]` — *Unverified: no doc comment*
<a id="member-type"></a>
- `type: "tetra"` — *Unverified: no doc comment*
<a id="member-plasticstrain"></a>
- `plasticStrain: number[][]` — *Unverified: no doc comment*
<a id="member-equivalentplasticstrain"></a>
- `equivalentPlasticStrain: number` — *Unverified: no doc comment*
<a id="member-deviatoricplasticwork"></a>
- `readonly deviatoricPlasticWork?: number` — Non-associated flow stores the accumulated q Δλ per reference volume in Pa.
<a id="member-yieldstress"></a>
- `yieldStress: number` — Updated yield stress and equivalent stress in Pa.
<a id="member-vonmises"></a>
- `vonMises: number` — *Unverified: no doc comment*
<a id="member-increment"></a>
- `increment: number` — Increase of equivalent plastic strain during this trial.
<a id="member-druckerprager"></a>
- `druckerPrager?: DruckerPragerResponse` — *Unverified: no doc comment*

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L119`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/plastic.ts#L119)

<!-- END GENERATED -->
