[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialLinearOptions

# SpatialLinearOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-linear.ts:13`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/spatial-linear.ts#L13)

**Usage**

```ts
interface SpatialLinearOptions
```

Factorization controls for a sparse spatial system.

## Import

```ts
import type { SpatialLinearOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialLinearOptions
```

## Public Members

<a id="member-ordering"></a>
- `readonly ordering?: "NATURAL" | "MMD_AT_PLUS_A" | "COLAMD"` — Column ordering for the nonsymmetric factorization. Defaults to NATURAL.
<a id="member-relativetolerance"></a>
- `readonly relativeTolerance?: number` — Tolerances on the actual residual of the free equations.
<a id="member-absolutetolerance"></a>
- `readonly absoluteTolerance?: number` — *Unverified: no doc comment*
<a id="member-maxrefinements"></a>
- `readonly maxRefinements?: number` — Extra triangular solves against the recomputed residual. Defaults to two.

## See Also

[`SparseSpatialSolveResult`](SparseSpatialSolveResult.md) · [`SparseSpatialSolverOptions`](SparseSpatialSolverOptions.md) · [`SpatialLinearReport`](SpatialLinearReport.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-linear.ts#L13`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/spatial-linear.ts#L13)

<!-- END GENERATED -->
