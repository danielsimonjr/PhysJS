[PhysJS Reference](../../index.md) / [Continuum](index.md) / CosseratFiberSection

# CosseratFiberSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/cosserat-fiber.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/cosserat-fiber.ts#L19)

**Usage**

```ts
interface CosseratFiberSection
```

Mesh in the local Y,Z plane, with vertex coordinates in metres.

## Import

```ts
import type { CosseratFiberSection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CosseratFiberSection
```

## Public Members

<a id="member-vertices"></a>
- `readonly vertices: readonly (readonly number[])[]` — *Unverified: no doc comment*
<a id="member-triangles"></a>
- `readonly triangles: readonly (readonly number[])[]` — Three zero-based vertex indices per triangle.
<a id="member-materials"></a>
- `readonly materials: readonly CosseratFiberMaterial[]` — One material throughout or one per vertex or triangle.
<a id="member-materialrule"></a>
- `readonly materialRule?: "triangle" | "vertex"` — *Unverified: no doc comment*
<a id="member-strainmeasure"></a>
- `readonly strainMeasure?: "engineering" | "green-lagrange"` — The default engineering law uses small material strains. The finite law uses Green axial strain and second Piola stress for elasticity and yield.
<a id="member-quadrature"></a>
- `readonly quadrature?: 3 | 6 | 7` — Positive triangle quadrature. Engineering defaults to three points, six for varying vertex data. Green defaults to six or seven respectively.

## See Also

[`CosseratFiber`](CosseratFiber.md) · [`CosseratFiberLaw`](CosseratFiberLaw.md) · [`CosseratFiberMaterial`](CosseratFiberMaterial.md) · [`cosseratFiberProperties`](cosseratFiberProperties.md) · [`CosseratFiberResponse`](CosseratFiberResponse.md) · [`cosseratFiberSectionResponse`](cosseratFiberSectionResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cosserat-fiber.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/cosserat-fiber.ts#L19)

<!-- END GENERATED -->
