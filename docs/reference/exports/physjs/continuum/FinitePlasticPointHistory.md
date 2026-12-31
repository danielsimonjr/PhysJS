[PhysJS Reference](../../index.md) / [Continuum](index.md) / FinitePlasticPointHistory

# FinitePlasticPointHistory

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/finite-plastic.ts:60`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/finite-plastic.ts#L60)

**Usage**

```ts
interface FinitePlasticPointHistory
```

Plastic metric and internal state retained between load steps.

## Import

```ts
import type { FinitePlasticPointHistory } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FinitePlasticPointHistory
```

## Public Members

<a id="member-inverseplasticmetric"></a>
- `readonly inversePlasticMetric: readonly (readonly number[])[]` — Symmetric inverse right plastic metric Fp^-1 Fp^-T in reference axes.
<a id="member-equivalentplasticstrain"></a>
- `readonly equivalentPlasticStrain: number` — *Unverified: no doc comment*
<a id="member-deviatoricplasticwork"></a>
- `readonly deviatoricPlasticWork?: number` — Non-associated flow stores the accumulated q Δλ per reference volume in Pa.

## See Also

[`createFinitePlastic`](createFinitePlastic.md) · [`createSparseFinitePlastic`](createSparseFinitePlastic.md) · [`FinitePlastic`](FinitePlastic.md) · [`FinitePlasticElementResponse`](FinitePlasticElementResponse.md) · [`FinitePlasticForceVolume`](FinitePlasticForceVolume.md) · [`FinitePlasticHistory`](FinitePlasticHistory.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/finite-plastic.ts#L60`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/finite-plastic.ts#L60)

<!-- END GENERATED -->
