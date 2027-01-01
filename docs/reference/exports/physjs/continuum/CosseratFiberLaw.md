[PhysJS Reference](../../index.md) / [Continuum](index.md) / CosseratFiberLaw

# CosseratFiberLaw

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/cosserat-fiber.ts:69`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/cosserat-fiber.ts#L69)

**Usage**

```ts
interface CosseratFiberLaw
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { CosseratFiberLaw } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CosseratFiberLaw
```

## Public Members

<a id="member-points"></a>
- `points: FiberPoint[]` — *Unverified: no doc comment*
<a id="member-greenvertices"></a>
- `greenVertices?: number[][]` — Used triangle vertices for the finite law's determinant check.
<a id="member-shear"></a>
- `shear: number[][]` — Shear part of the six-by-six stiffness.
<a id="member-rigidity"></a>
- `rigidity: number[][]` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `offset: number` — Starts a signed then accumulated block per material station.
<a id="member-yielding"></a>
- `yielding: boolean` — *Unverified: no doc comment*

## See Also

[`CosseratFiber`](CosseratFiber.md) · [`CosseratFiberMaterial`](CosseratFiberMaterial.md) · [`cosseratFiberProperties`](cosseratFiberProperties.md) · [`CosseratFiberResponse`](CosseratFiberResponse.md) · [`CosseratFiberSection`](CosseratFiberSection.md) · [`cosseratFiberSectionResponse`](cosseratFiberSectionResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cosserat-fiber.ts#L69`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/cosserat-fiber.ts#L69)

<!-- END GENERATED -->
