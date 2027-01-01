[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialShellLayerResponse

# SpatialShellLayerResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-plastic.ts:46`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/shell-plastic.ts#L46)

**Usage**

```ts
interface SpatialShellLayerResponse
```

In-plane plastic ply measurements include both faces and all interior sites.

## Import

```ts
import type { SpatialShellLayerResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialShellLayerResponse
```

## Public Members

<a id="member-points"></a>
- `points?: ShellPlasticPoint[]` — *Unverified: no doc comment*
<a id="member-angle"></a>
- `angle: number` — *Unverified: no doc comment*
<a id="member-bottom"></a>
- `bottom: ShellLayerFace` — *Unverified: no doc comment*
<a id="member-top"></a>
- `top: ShellLayerFace` — *Unverified: no doc comment*
<a id="member-transversestrain"></a>
- `transverseStrain: number[]` — Engineering shear in material axes 13, 23.
<a id="member-transversestress"></a>
- `transverseStress: number[]` — Effective transverse shear in Pa, including the 5/6 correction.

## See Also

[`ShellHillYield`](ShellHillYield.md) · [`ShellPlasticity`](ShellPlasticity.md) · [`ShellPlasticPoint`](ShellPlasticPoint.md) · [`SpatialShellElementResponse`](SpatialShellElementResponse.md) · [`SpatialShellLayer`](SpatialShellLayer.md) · [`SpatialShellSection`](SpatialShellSection.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-plastic.ts#L46`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/shell-plastic.ts#L46)

<!-- END GENERATED -->
