[PhysJS Reference](../../index.md) / [Continuum](index.md) / HexaPlasticHistory

# HexaPlasticHistory

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:79`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/plastic.ts#L79)

**Usage**

```ts
interface HexaPlasticHistory
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { HexaPlasticHistory } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface HexaPlasticHistory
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

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md) · [`PlasticHistory`](PlasticHistory.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L79`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/plastic.ts#L79)

<!-- END GENERATED -->
