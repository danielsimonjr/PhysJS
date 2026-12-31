[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellLayer

# ShellLayer

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/laminate.ts:6`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/laminate.ts#L6)

**Usage**

```ts
interface ShellLayer
```

Orthotropic plane-stress ply, with through-thickness direction 3.

## Import

```ts
import type { ShellLayer } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellLayer
```

## Public Members

<a id="member-thickness"></a>
- `readonly thickness: number` — Thickness in m and mass density in kg/m³.
<a id="member-density"></a>
- `readonly density: number` — *Unverified: no doc comment*
<a id="member-young1"></a>
- `readonly young1: number` — Engineering moduli in Pa along the material directions.
<a id="member-young2"></a>
- `readonly young2: number` — *Unverified: no doc comment*
<a id="member-shear12"></a>
- `readonly shear12: number` — *Unverified: no doc comment*
<a id="member-shear13"></a>
- `readonly shear13: number` — *Unverified: no doc comment*
<a id="member-shear23"></a>
- `readonly shear23: number` — *Unverified: no doc comment*
<a id="member-poisson12"></a>
- `readonly poisson12: number` — Transverse contraction in direction 2 under uniaxial stress in direction 1.
<a id="member-angle"></a>
- `readonly angle?: number` — Radians from element X toward Y to material direction 1. Defaults to zero.

## See Also

[`LayeredShellElement`](LayeredShellElement.md) · [`ShellLayerFace`](ShellLayerFace.md) · [`ShellLayerResponse`](ShellLayerResponse.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/laminate.ts#L6`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/laminate.ts#L6)

<!-- END GENERATED -->
