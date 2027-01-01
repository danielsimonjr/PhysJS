[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseSolveError

# SparseSolveError

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** class · **Entry:** `.` · **Source:** [`functions/src/continuum/sparse-solver.ts:66`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/sparse-solver.ts#L66)

**Usage**

```ts
new SparseSolveError(report)
```

Failure of the sparse linear solver.

## Import

```ts
import { SparseSolveError } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
class SparseSolveError
new SparseSolveError(report: SparseSolveReport): SparseSolveError
```

## Public Members

<a id="member-report"></a>
- `readonly report: SparseSolveReport` — *Unverified: no doc comment*
<a id="member-name"></a>
- `name: string` — *Unverified: no doc comment*
<a id="member-message"></a>
- `message: string` — *Unverified: no doc comment*
<a id="member-stack"></a>
- `stack?: string` — *Unverified: no doc comment*
<a id="member-cause"></a>
- `cause?: unknown` — *Unverified: no doc comment*

## See Also

[`SparseSolveReport`](SparseSolveReport.md) · [`SparseSolverOptions`](SparseSolverOptions.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/sparse-solver.ts#L66`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/sparse-solver.ts#L66)

<!-- END GENERATED -->
