[PhysJS Reference](../../index.md) / [Continuum](index.md) / CosseratResponse

# CosseratResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/cosserat.ts:72`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/cosserat.ts#L72)

**Usage**

```ts
interface CosseratResponse
```

Section response. Energies and dissipation are per undeformed length.

## Import

```ts
import type { CosseratResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CosseratResponse
```

## Public Members

<a id="member-strain"></a>
- `readonly strain: number[]` — *Unverified: no doc comment*
<a id="member-stress"></a>
- `readonly stress: number[]` — *Unverified: no doc comment*
<a id="member-elasticstrain"></a>
- `readonly elasticStrain: number[]` — Six generalized elastic deformations, force-equivalent for fiber sections.
<a id="member-fibers"></a>
- `readonly fibers?: CosseratFiber[]` — Individual material responses in triangle then quadrature order.
<a id="member-increment"></a>
- `readonly increment: number[]` — *Unverified: no doc comment*
<a id="member-tangent"></a>
- `readonly tangent: number[]` — Diagonal of the algorithmic stress derivative.
<a id="member-tangentmatrix"></a>
- `readonly tangentMatrix?: number[][]` — Full algorithmic derivative for a matrix-based section.
<a id="member-elastic"></a>
- `readonly elastic: number` — *Unverified: no doc comment*
<a id="member-shearelastic"></a>
- `readonly shearElastic?: number` — Stored XY and XZ shear energy, including twist, for finite fibers.
<a id="member-hardening"></a>
- `readonly hardening: number` — *Unverified: no doc comment*
<a id="member-dissipated"></a>
- `readonly dissipated: number` — Irreversible energy increment relative to the supplied history.
<a id="member-dissipation"></a>
- `readonly dissipation: number` — Total irreversible energy over the loading history, including this trial.
<a id="member-plasticstrain"></a>
- `readonly plasticStrain: readonly number[]` — *Unverified: no doc comment*
<a id="member-accumulated"></a>
- `readonly accumulated: readonly number[]` — *Unverified: no doc comment*

## See Also

[`CosseratBeam`](CosseratBeam.md) · [`CosseratDamping`](CosseratDamping.md) · [`CosseratHistory`](CosseratHistory.md) · [`CosseratMatrix`](CosseratMatrix.md) · [`CosseratPlasticity`](CosseratPlasticity.md) · [`cosseratSectionResponse`](cosseratSectionResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cosserat.ts#L72`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/cosserat.ts#L72)

<!-- END GENERATED -->
