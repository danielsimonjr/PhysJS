[PhysJS Reference](../../index.md) / [Continuum](index.md) / HexaPlasticResponse

# HexaPlasticResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:125`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/plastic.ts#L125)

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
<a id="member-strain"></a>
- `strain: number[][]` — *Unverified: no doc comment*
<a id="member-stress"></a>
- `stress: number[][]` — *Unverified: no doc comment*
<a id="member-plasticstrain"></a>
- `plasticStrain: number[][]` — *Unverified: no doc comment*
<a id="member-equivalentplasticstrain"></a>
- `equivalentPlasticStrain: number` — *Unverified: no doc comment*
<a id="member-deviatoricplasticwork"></a>
- `readonly deviatoricPlasticWork?: number` — Non-associated flow stores the accumulated q Δλ per reference volume in Pa.
<a id="member-elasticstrain"></a>
- `elasticStrain: number[][]` — *Unverified: no doc comment*
<a id="member-yieldstress"></a>
- `yieldStress: number` — Updated yield stress and equivalent stress in Pa.
<a id="member-vonmises"></a>
- `vonMises: number` — *Unverified: no doc comment*
<a id="member-increment"></a>
- `increment: number` — Increase of equivalent plastic strain during this trial.
<a id="member-druckerprager"></a>
- `druckerPrager?: DruckerPragerResponse` — *Unverified: no doc comment*

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md) · [`PlasticHistory`](PlasticHistory.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L125`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/plastic.ts#L125)

<!-- END GENERATED -->
