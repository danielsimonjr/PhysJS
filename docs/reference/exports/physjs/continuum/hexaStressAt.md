[PhysJS Reference](../../index.md) / [Continuum](index.md) / hexaStressAt

# hexaStressAt

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/structure.ts:706`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/structure.ts#L706)

**Usage**

```ts
hexaStressAt(s, index, coordinates)
```

Small strain and stress at hexahedral coordinates (r,s,t) in [−1,1]³.

## Import

```ts
import { hexaStressAt } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function hexaStressAt(s: Structure | SparseStructure, index: number, coordinates: readonly number[]): { vonMises: number; enhancement: HexaStrainResult; type: "hexa"; strain: number[][]; stress: number[][]; }
```

## See Also

[`createSparseStructure`](createSparseStructure.md) · [`createStructure`](createStructure.md) · [`elementStress`](elementStress.md) · [`ElementStress`](ElementStress-type-2.md) · [`HexaCurvature`](HexaCurvature-interface-2.md) · [`HexaElement`](HexaElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/structure.ts#L706`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/structure.ts#L706)

<!-- END GENERATED -->
