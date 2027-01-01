[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellPlasticPoint

# ShellPlasticPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-plastic.ts:34`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/shell-plastic.ts#L34)

**Usage**

```ts
interface ShellPlasticPoint
```

Material state at a depth in a plastic ply. Strain triples use engineering shear.

## Import

```ts
import type { ShellPlasticPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellPlasticPoint
```

## Public Members

<a id="member-plasticstrain"></a>
- `plasticStrain: number[]` — *Unverified: no doc comment*
<a id="member-elasticstrain"></a>
- `elasticStrain: number[]` — *Unverified: no doc comment*
<a id="member-equivalentplasticstrain"></a>
- `equivalentPlasticStrain: number` — *Unverified: no doc comment*
<a id="member-equivalentstress"></a>
- `equivalentStress: number` — *Unverified: no doc comment*
<a id="member-yieldstress"></a>
- `yieldStress: number` — Current yield threshold including hardening in Pa.
<a id="member-increment"></a>
- `increment: number` — Change in equivalent plastic strain from the last accepted state.
<a id="member-z"></a>
- `z: number` — Signed distance from the geometric midsurface in m.
<a id="member-strain"></a>
- `strain: number[]` — Material components 11, 22, 12 with engineering shear.
<a id="member-stress"></a>
- `stress: number[]` — Plane-stress components 11, 22, 12 in Pa.

## See Also

[`ShellHillYield`](ShellHillYield.md) · [`ShellPlasticity`](ShellPlasticity.md) · [`SpatialShellElementResponse`](SpatialShellElementResponse.md) · [`SpatialShellLayer`](SpatialShellLayer.md) · [`SpatialShellLayerResponse`](SpatialShellLayerResponse.md) · [`SpatialShellSection`](SpatialShellSection.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-plastic.ts#L34`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/shell-plastic.ts#L34)

<!-- END GENERATED -->
