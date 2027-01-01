[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseSpatialSolveResult

# SparseSpatialSolveResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-linear.ts:33`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/spatial-linear.ts#L33)

**Usage**

```ts
interface SparseSpatialSolveResult
```

Nonlinear solution and reports from the sparse linear solves.

## Import

```ts
import type { SparseSpatialSolveResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseSpatialSolveResult
```

## Public Members

<a id="member-linear"></a>
- `readonly linear: readonly SpatialLinearReport[]` — One sparse LU report per accepted Newton update. Iterations count triangular solve pairs.
<a id="member-iterations"></a>
- `iterations: number` — Total accepted Newton corrections.
<a id="member-backtracks"></a>
- `backtracks: number` — Total rejected trial corrections.
<a id="member-residual"></a>
- `residual: number` — Euclidean norm of the final free residual in N.

## See Also

[`SparseSpatialSolverOptions`](SparseSpatialSolverOptions.md) · [`SpatialLinearOptions`](SpatialLinearOptions.md) · [`SpatialLinearReport`](SpatialLinearReport.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-linear.ts#L33`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/spatial-linear.ts#L33)

<!-- END GENERATED -->
