[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialLinearReport

# SpatialLinearReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-linear.ts:28`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/spatial-linear.ts#L28)

**Usage**

```ts
interface SpatialLinearReport
```

Factorization statistics for a sparse linear solve.

## Import

```ts
import type { SpatialLinearReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialLinearReport
```

## Public Members

<a id="member-factornonzeros"></a>
- `readonly factorNonzeros: number` — Combined stored entries of the sparse lower and upper factors, including diagonals.
<a id="member-converged"></a>
- `readonly converged: boolean` — *Unverified: no doc comment*
<a id="member-reason"></a>
- `readonly reason: "converged" | "iteration-limit" | "non-positive-diagonal" | "breakdown" | "residual"` — *Unverified: no doc comment*
<a id="member-iterations"></a>
- `readonly iterations: number` — *Unverified: no doc comment*
<a id="member-residual"></a>
- `readonly residual: number` — Recomputed 2-norm of b − A x on the free degrees of freedom.
<a id="member-rhsnorm"></a>
- `readonly rhsNorm: number` — *Unverified: no doc comment*
<a id="member-tolerance"></a>
- `readonly tolerance: number` — Maximum accepted absolute residual.
<a id="member-freedofs"></a>
- `readonly freeDofs: number` — *Unverified: no doc comment*
<a id="member-nonzeros"></a>
- `readonly nonzeros: number` — Nonzero entries in the reduced system.

## See Also

[`SparseSpatialSolveResult`](SparseSpatialSolveResult.md) · [`SparseSpatialSolverOptions`](SparseSpatialSolverOptions.md) · [`SpatialLinearOptions`](SpatialLinearOptions.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-linear.ts#L28`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/spatial-linear.ts#L28)

<!-- END GENERATED -->
