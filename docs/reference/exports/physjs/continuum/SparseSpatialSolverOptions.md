[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseSpatialSolverOptions

# SparseSpatialSolverOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-linear.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/spatial-linear.ts#L24)

**Usage**

```ts
interface SparseSpatialSolverOptions
```

Nonlinear and linear solver settings for a sparse spatial model.

## Import

```ts
import type { SparseSpatialSolverOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseSpatialSolverOptions
```

## Public Members

<a id="member-linear"></a>
- `readonly linear?: SpatialLinearOptions` — *Unverified: no doc comment*
<a id="member-steps"></a>
- `readonly steps?: number` — Equal load increments in statics, equal time increments in dynamics. Defaults to 1.
<a id="member-maxiterations"></a>
- `readonly maxIterations?: number` — Newton corrections per increment. Defaults to 30.
<a id="member-relativetolerance"></a>
- `readonly relativeTolerance?: number` — Relative to the initial free residual of each increment. Defaults to 1e-9.
<a id="member-absolutetolerance"></a>
- `readonly absoluteTolerance?: number` — Absolute residual tolerance in N. Defaults to 1e-9.

## See Also

[`SparseSpatialSolveResult`](SparseSpatialSolveResult.md) · [`SpatialLinearOptions`](SpatialLinearOptions.md) · [`SpatialLinearReport`](SpatialLinearReport.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-linear.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/spatial-linear.ts#L24)

<!-- END GENERATED -->
