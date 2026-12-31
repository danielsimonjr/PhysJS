[PhysJS Reference](../../index.md) / [Continuum](index.md) / HexaElement

# HexaElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/structure.ts:102`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/structure.ts#L102)

**Usage**

```ts
interface HexaElement
```

Eight-node trilinear brick. Use the four corners of the lower face counterclockwise as seen from the upper face, then their upper partners.

## Import

```ts
import type { HexaElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HexaElement
```

## Public Members

<a id="member-type"></a>
- `readonly type: "hexa"` — *Unverified: no doc comment*
<a id="member-poisson"></a>
- `readonly poisson: number` — *Unverified: no doc comment*
<a id="member-order"></a>
- `readonly order?: 1 | 2` — Eight trilinear corners (default), or order 2 with an additional twelve edge nodes AB, BC, CD, DA, EF, FG, GH, HE, AE, BF, CG, DH.
<a id="member-integration"></a>
- `readonly integration?: "full" | "reduced"` — Twenty-node stiffness integration. Full uses 27 points. Reduced uses eight and may have additional zero-energy modes on underconstrained meshes.
<a id="member-curvature"></a>
- `readonly curvature?: boolean | HexaCurvature` — Add nine local curvature freedoms on an affine brick. Uses consistent mass.
<a id="member-enhancedstrain"></a>
- `readonly enhancedStrain?: HexaStrainRule` — Condense nine local enhanced strain parameters for linear elasticity or StVK. Choose eas9 for patch consistency, chrono-10 for the native local frame.
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-young"></a>
- `readonly young: number` — Young's modulus in Pa.
<a id="member-density"></a>
- `readonly density: number` — kg/m³.

## See Also

[`createSparseStructure`](createSparseStructure.md) · [`createStructure`](createStructure.md) · [`elementStress`](elementStress.md) · [`ElementStress`](ElementStress-type-2.md) · [`HexaCurvature`](HexaCurvature-interface-2.md) · [`hexaStressAt`](hexaStressAt.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/structure.ts#L102`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/structure.ts#L102)

<!-- END GENERATED -->
