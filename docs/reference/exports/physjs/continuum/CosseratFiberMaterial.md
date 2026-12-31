[PhysJS Reference](../../index.md) / [Continuum](index.md) / CosseratFiberMaterial

# CosseratFiberMaterial

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/cosserat-fiber.ts:9`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/cosserat-fiber.ts#L9)

**Usage**

```ts
interface CosseratFiberMaterial
```

Local material, stresses and hardening slopes in Pa. Shear stays elastic.

## Import

```ts
import type { CosseratFiberMaterial } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CosseratFiberMaterial
```

## Public Members

<a id="member-young"></a>
- `readonly young: number` — *Unverified: no doc comment*
<a id="member-shear"></a>
- `readonly shear: number` — *Unverified: no doc comment*
<a id="member-yield"></a>
- `readonly yield?: number` — Omit for elastic axial behavior.
<a id="member-hardening"></a>
- `readonly hardening?: number` — *Unverified: no doc comment*
<a id="member-kinematichardening"></a>
- `readonly kinematicHardening?: number` — *Unverified: no doc comment*

## See Also

[`CosseratFiber`](CosseratFiber.md) · [`CosseratFiberLaw`](CosseratFiberLaw.md) · [`cosseratFiberProperties`](cosseratFiberProperties.md) · [`CosseratFiberResponse`](CosseratFiberResponse.md) · [`CosseratFiberSection`](CosseratFiberSection.md) · [`cosseratFiberSectionResponse`](cosseratFiberSectionResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cosserat-fiber.ts#L9`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/cosserat-fiber.ts#L9)

<!-- END GENERATED -->
