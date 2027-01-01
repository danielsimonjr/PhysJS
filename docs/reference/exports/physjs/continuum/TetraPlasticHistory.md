[PhysJS Reference](../../index.md) / [Continuum](index.md) / TetraPlasticHistory

# TetraPlasticHistory

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:72`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/plastic.ts#L72)

**Usage**

```ts
interface TetraPlasticHistory
```

Plastic strain and hardening at one tetrahedral material point.

## Import

```ts
import type { TetraPlasticHistory } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TetraPlasticHistory
```

## Public Members

<a id="member-type"></a>
- `type: "tetra"` — *Unverified: no doc comment*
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

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L72`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/plastic.ts#L72)

<!-- END GENERATED -->
