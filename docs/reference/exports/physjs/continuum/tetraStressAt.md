[PhysJS Reference](../../index.md) / [Continuum](index.md) / tetraStressAt

# tetraStressAt

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/structure.ts:693`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/structure.ts#L693)

**Usage**

```ts
tetraStressAt(s, index, coordinates)
```

Small strain and stress at the barycentric coordinates of B,C,D.

## Import

```ts
import { tetraStressAt } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function tetraStressAt(s: Structure | SparseStructure, index: number, coordinates: readonly number[]): { vonMises: number; enhancement: HexaStrainResult; type: "tetra"; strain: number[][]; stress: number[][]; }
```

## See Also

[`createSparseStructure`](createSparseStructure.md) · [`createStructure`](createStructure.md) · [`elementStress`](elementStress.md) · [`ElementStress`](ElementStress-type-2.md) · [`HexaCurvature`](HexaCurvature-interface-2.md) · [`HexaElement`](HexaElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/structure.ts#L693`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/structure.ts#L693)

<!-- END GENERATED -->
