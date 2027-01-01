[PhysJS Reference](../../index.md) / [Continuum](index.md) / PlasticMaterial

# PlasticMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:44`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/plastic.ts#L44)

**Usage**

```ts
interface PlasticMaterial
```

Constitutive parameters for plastic deformation.

## Import

```ts
import type { PlasticMaterial } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlasticMaterial
```

## Public Members

<a id="member-yieldstress"></a>
- `readonly yieldStress: number` — Initial yield stress in Pa, uniaxial for J2 or calibrated for Drucker–Prager.
<a id="member-hardening"></a>
- `readonly hardening?: number` — Increase of yield stress per unit equivalent plastic strain in Pa. Default zero.
<a id="member-druckerprager"></a>
- `readonly druckerPrager?: DruckerPragerOptions` — Pressure-dependent yield for tetrahedra or bricks. Omit for J2.

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L44`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/plastic.ts#L44)

<!-- END GENERATED -->
