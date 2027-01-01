[PhysJS Reference](../../index.md) / [Continuum](index.md) / QuadraticTetraElement

# QuadraticTetraElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/structure.ts:85`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/structure.ts#L85)

**Usage**

```ts
interface QuadraticTetraElement
```

Ten-node isoparametric tetrahedron. Use A, B, C, D, AB, BC, CA, AD, BD, CD.

## Import

```ts
import type { QuadraticTetraElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface QuadraticTetraElement
```

## Public Members

<a id="member-type"></a>
- `readonly type: "tetra"` — *Unverified: no doc comment*
<a id="member-order"></a>
- `readonly order: 2` — *Unverified: no doc comment*
<a id="member-poisson"></a>
- `readonly poisson: number` — *Unverified: no doc comment*
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-young"></a>
- `readonly young: number` — Young's modulus in Pa.
<a id="member-density"></a>
- `readonly density: number` — kg/m³.

## See Also

[`createSparseStructure`](createSparseStructure.md) · [`createStructure`](createStructure.md) · [`elementStress`](elementStress.md) · [`ElementStress`](ElementStress-type-2.md) · [`HexaCurvature`](HexaCurvature-interface-2.md) · [`HexaElement`](HexaElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/structure.ts#L85`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/structure.ts#L85)

<!-- END GENERATED -->
