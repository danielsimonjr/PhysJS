[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialShellElementResponse

# SpatialShellElementResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-plastic.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/shell-plastic.ts#L58)

**Usage**

```ts
interface SpatialShellElementResponse
```

Section at the requested point, with all four integration stations for plastic panels.

## Import

```ts
import type { SpatialShellElementResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialShellElementResponse
```

## Public Members

<a id="member-stations"></a>
- `stations?: (SpatialShellSection & { r: number; s: number; })[]` — *Unverified: no doc comment*
<a id="member-layers"></a>
- `layers: SpatialShellLayerResponse[]` — Material-axis stresses and strains in bottom-to-top ply order.
<a id="member-reissner"></a>
- `reissner?: ReissnerResponse` — Additional unsymmetric shear and rotation modes of a Reissner panel.
<a id="member-strain"></a>
- `strain: number[]` — *Unverified: no doc comment*
<a id="member-curvature"></a>
- `curvature: number[]` — *Unverified: no doc comment*
<a id="member-transversestrain"></a>
- `transverseStrain: number[]` — *Unverified: no doc comment*
<a id="member-membrane"></a>
- `membrane: number[]` — In-plane force per length, ordered xx, yy, xy.
<a id="member-moment"></a>
- `moment: number[]` — Bending moment per length, ordered xx, yy, xy.
<a id="member-shear"></a>
- `shear: number[]` — Transverse force per length, ordered xz, yz.

## See Also

[`ShellHillYield`](ShellHillYield.md) · [`ShellPlasticity`](ShellPlasticity.md) · [`ShellPlasticPoint`](ShellPlasticPoint.md) · [`SpatialShellLayer`](SpatialShellLayer.md) · [`SpatialShellLayerResponse`](SpatialShellLayerResponse.md) · [`SpatialShellSection`](SpatialShellSection.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-plastic.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/shell-plastic.ts#L58)

<!-- END GENERATED -->
