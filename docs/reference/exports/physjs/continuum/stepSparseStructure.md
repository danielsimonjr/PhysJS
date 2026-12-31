[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepSparseStructure

# stepSparseStructure

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/structure.ts:600`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/structure.ts#L600)

**Usage**

```ts
stepSparseStructure(s, dt, method, options)
```

Implicit dynamics on the reduced sparse system. A rejected solve leaves time and state intact.

## Import

```ts
import { stepSparseStructure } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepSparseStructure(s: SparseStructure, dt: number, method?: StructureIntegrator, options?: SparseSolverOptions): SparseSolveReport
```

## See Also

[`createSparseStructure`](createSparseStructure.md) · [`createStructure`](createStructure.md) · [`elementStress`](elementStress.md) · [`ElementStress`](ElementStress-type-2.md) · [`HexaCurvature`](HexaCurvature-interface-2.md) · [`HexaElement`](HexaElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/structure.ts#L600`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/structure.ts#L600)

<!-- END GENERATED -->
