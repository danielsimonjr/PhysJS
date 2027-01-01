[PhysJS Reference](../../index.md) / [Continuum](index.md) / HexaPlasticHistory

# HexaPlasticHistory

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:86`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/plastic.ts#L86)

**Usage**

```ts
interface HexaPlasticHistory
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { HexaPlasticHistory } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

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
<a id="member-capplasticstrain"></a>
- `readonly capPlasticStrain?: number` — Accumulated compressive cap plastic volumetric compaction strain (>= 0).
<a id="member-capplasticwork"></a>
- `readonly capPlasticWork?: number` — Accumulated elliptical cap plastic dissipation density in Pa.
<a id="member-tensionplasticstrain"></a>
- `readonly tensionPlasticStrain?: number` — Accumulated hydrostatic tension-cutoff plastic volumetric expansion strain (>= 0).

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md) · [`PlasticHistory`](PlasticHistory.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L86`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/plastic.ts#L86)

<!-- END GENERATED -->
