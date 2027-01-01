[PhysJS Reference](../../index.md) / [Continuum](index.md) / TetraElement

# TetraElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/structure.ts:78`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/structure.ts#L78)

**Usage**

```ts
interface TetraElement
```

Four-node linear tetrahedron.

## Import

```ts
import type { TetraElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TetraElement
```

## Public Members

<a id="member-type"></a>
- `readonly type: "tetra"` — *Unverified: no doc comment*
<a id="member-order"></a>
- `readonly order?: 1` — *Unverified: no doc comment*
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
- Source [`functions/src/continuum/structure.ts#L78`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/structure.ts#L78)

<!-- END GENERATED -->
