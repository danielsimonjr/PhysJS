[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialShellLayer

# SpatialShellLayer

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-plastic.ts:29`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/shell-plastic.ts#L29)

**Usage**

```ts
interface SpatialShellLayer
```

A spatial-shell layer may accumulate independent permanent strains.

## Import

```ts
import type { SpatialShellLayer } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialShellLayer
```

## Public Members

<a id="member-plasticity"></a>
- `readonly plasticity?: ShellPlasticity` — *Unverified: no doc comment*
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

[`ShellHillYield`](ShellHillYield.md) · [`ShellPlasticity`](ShellPlasticity.md) · [`ShellPlasticPoint`](ShellPlasticPoint.md) · [`SpatialShellElementResponse`](SpatialShellElementResponse.md) · [`SpatialShellLayerResponse`](SpatialShellLayerResponse.md) · [`SpatialShellSection`](SpatialShellSection.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-plastic.ts#L29`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/shell-plastic.ts#L29)

<!-- END GENERATED -->
