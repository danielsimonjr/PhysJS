[PhysJS Reference](../../index.md) / [Continuum](index.md) / ElementStress

# ElementStress

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/structure.ts:630`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/structure.ts#L630)

**Usage**

```ts
type ElementStress
```

Stress result for a structural element.

## Import

```ts
import type { ElementStress } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ElementStress =
  | { type: 'truss'; strain: number; stress: number; force: number }
  | (({ type: 'tetra' } | { type: 'hexa' }) & {
      stress: number[][];
      strain: number[][];
      vonMises: number;
      enhancement?: HexaStrainResult;
    });
```

## See Also

[`createSparseStructure`](createSparseStructure.md) · [`createStructure`](createStructure.md) · [`elementStress`](elementStress.md) · [`HexaCurvature`](HexaCurvature-interface-2.md) · [`HexaElement`](HexaElement.md) · [`hexaStressAt`](hexaStressAt.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/structure.ts#L630`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/structure.ts#L630)

<!-- END GENERATED -->
