[PhysJS Reference](../../index.md) / [Continuum](index.md) / CosseratFiber

# CosseratFiber

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/cosserat-fiber.ts:34`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/cosserat-fiber.ts#L34)

**Usage**

```ts
interface CosseratFiber
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { CosseratFiber } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CosseratFiber
```

## Public Members

<a id="member-triangle"></a>
- `readonly triangle: number` — *Unverified: no doc comment*
<a id="member-y"></a>
- `readonly y: number` — *Unverified: no doc comment*
<a id="member-z"></a>
- `readonly z: number` — *Unverified: no doc comment*
<a id="member-area"></a>
- `readonly area: number` — Tributary cross-sectional area, m².
<a id="member-strain"></a>
- `readonly strain: number[]` — Axial and two engineering shear components. For the finite law these are E11, 2 E12, 2 E13 and the stresses are S11, S12, S13.
<a id="member-stress"></a>
- `readonly stress: number[]` — *Unverified: no doc comment*
<a id="member-gradient"></a>
- `readonly gradient?: number[]` — First column of the deformation gradient in the moving section axes. Present with the Green law, whose other two columns are unit Y and Z.
<a id="member-firstpiola"></a>
- `readonly firstPiola?: number[]` — First Piola traction on the positive X face, per unit reference area.
<a id="member-referencejacobian"></a>
- `readonly referenceJacobian?: number` — Volume per unit tributary area and reference arc length.
<a id="member-plasticstrain"></a>
- `readonly plasticStrain: number` — Signed axial plastic strain, accumulated magnitude and current increment magnitude.
<a id="member-accumulated"></a>
- `readonly accumulated: number` — *Unverified: no doc comment*
<a id="member-increment"></a>
- `readonly increment: number` — *Unverified: no doc comment*
<a id="member-tangent"></a>
- `readonly tangent: number` — Axial tangent modulus, dS11/dE11 for the finite law, Pa.

## See Also

[`CosseratFiberLaw`](CosseratFiberLaw.md) · [`CosseratFiberMaterial`](CosseratFiberMaterial.md) · [`cosseratFiberProperties`](cosseratFiberProperties.md) · [`CosseratFiberResponse`](CosseratFiberResponse.md) · [`CosseratFiberSection`](CosseratFiberSection.md) · [`cosseratFiberSectionResponse`](cosseratFiberSectionResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cosserat-fiber.ts#L34`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/cosserat-fiber.ts#L34)

<!-- END GENERATED -->
