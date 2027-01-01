[PhysJS Reference](../../index.md) / [Continuum](index.md) / FinitePlasticHistory

# FinitePlasticHistory

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/finite-plastic.ts:76`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/finite-plastic.ts#L76)

**Usage**

```ts
interface FinitePlasticHistory
```

History at the center and, for bricks and ten-node cells, all quadrature points.

## Import

```ts
import type { FinitePlasticHistory } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FinitePlasticHistory
```

## Public Members

<a id="member-points"></a>
- `readonly points?: readonly FinitePlasticPointHistory[]` — *Unverified: no doc comment*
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

[`createFinitePlastic`](createFinitePlastic.md) · [`createSparseFinitePlastic`](createSparseFinitePlastic.md) · [`FinitePlastic`](FinitePlastic.md) · [`FinitePlasticElementResponse`](FinitePlasticElementResponse.md) · [`FinitePlasticForceVolume`](FinitePlasticForceVolume.md) · [`FinitePlasticOptions`](FinitePlasticOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/finite-plastic.ts#L76`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/finite-plastic.ts#L76)

<!-- END GENERATED -->
