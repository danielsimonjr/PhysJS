[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialShellSection

# SpatialShellSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-plastic.ts:51`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/shell-plastic.ts#L51)

**Usage**

```ts
interface SpatialShellSection
```

Section resultants and local material response.

## Import

```ts
import type { SpatialShellSection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialShellSection
```

## Public Members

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

[`ShellHillYield`](ShellHillYield.md) · [`ShellPlasticity`](ShellPlasticity.md) · [`ShellPlasticPoint`](ShellPlasticPoint.md) · [`SpatialShellElementResponse`](SpatialShellElementResponse.md) · [`SpatialShellLayer`](SpatialShellLayer.md) · [`SpatialShellLayerResponse`](SpatialShellLayerResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-plastic.ts#L51`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/shell-plastic.ts#L51)

<!-- END GENERATED -->
