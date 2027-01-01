[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseSolveReport

# SparseSolveReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/sparse-solver.ts:50`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/sparse-solver.ts#L50)

**Usage**

```ts
interface SparseSolveReport
```

Convergence information from a sparse solve.

## Import

```ts
import type { SparseSolveReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseSolveReport
```

## Public Members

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

[`SparseSolveError`](SparseSolveError.md) · [`SparseSolverOptions`](SparseSolverOptions.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/sparse-solver.ts#L50`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/sparse-solver.ts#L50)

<!-- END GENERATED -->
