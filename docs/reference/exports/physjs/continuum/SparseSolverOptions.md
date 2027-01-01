[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseSolverOptions

# SparseSolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/sparse-solver.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/sparse-solver.ts#L39)

**Usage**

```ts
interface SparseSolverOptions
```

Iteration controls for a sparse system.

## Import

```ts
import type { SparseSolverOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseSolverOptions
```

## Public Members

<a id="member-preconditioner"></a>
- `readonly preconditioner?: "jacobi" | "none"` — Diagonal scaling is enabled by default.
<a id="member-relativetolerance"></a>
- `readonly relativeTolerance?: number` — Defaults to 1e-9, relative to the norm of the free right hand side.
<a id="member-absolutetolerance"></a>
- `readonly absoluteTolerance?: number` — Defaults to 1e-12 in N (statics) or N s (dynamics).
<a id="member-maxiterations"></a>
- `readonly maxIterations?: number` — *Unverified: no doc comment*

## See Also

[`SparseSolveError`](SparseSolveError.md) · [`SparseSolveReport`](SparseSolveReport.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/sparse-solver.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/sparse-solver.ts#L39)

<!-- END GENERATED -->
