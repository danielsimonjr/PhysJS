[PhysJS Reference](../../index.md) / [Continuum](index.md) / CosseratFiberResponse

# CosseratFiberResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/cosserat-fiber.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/cosserat-fiber.ts#L58)

**Usage**

```ts
interface CosseratFiberResponse
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { CosseratFiberResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CosseratFiberResponse
```

## Public Members

<a id="member-fibers"></a>
- `readonly fibers: CosseratFiber[]` — Individual material responses in triangle then quadrature order.
<a id="member-tangentmatrix"></a>
- `readonly tangentMatrix: number[][]` — Full algorithmic derivative for a matrix-based section.
<a id="member-strain"></a>
- `readonly strain: number[]` — *Unverified: no doc comment*
<a id="member-stress"></a>
- `readonly stress: number[]` — *Unverified: no doc comment*
<a id="member-elasticstrain"></a>
- `readonly elasticStrain: number[]` — Six generalized elastic deformations, force-equivalent for fiber sections.
<a id="member-increment"></a>
- `readonly increment: number[]` — *Unverified: no doc comment*
<a id="member-tangent"></a>
- `readonly tangent: number[]` — Diagonal of the algorithmic stress derivative.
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

[`CosseratFiber`](CosseratFiber.md) · [`CosseratFiberLaw`](CosseratFiberLaw.md) · [`CosseratFiberMaterial`](CosseratFiberMaterial.md) · [`cosseratFiberProperties`](cosseratFiberProperties.md) · [`CosseratFiberSection`](CosseratFiberSection.md) · [`cosseratFiberSectionResponse`](cosseratFiberSectionResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cosserat-fiber.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/cosserat-fiber.ts#L58)

<!-- END GENERATED -->
