[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseModeReport

# SparseModeReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/sparse-modes.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/sparse-modes.ts#L21)

**Usage**

```ts
interface SparseModeReport
```

Convergence information for the sparse mode calculation.

## Import

```ts
import type { SparseModeReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseModeReport
```

## Public Members

<a id="member-converged"></a>
- `readonly converged: boolean` — *Unverified: no doc comment*
<a id="member-reason"></a>
- `readonly reason: "converged" | "iteration-limit" | "breakdown" | "negative-eigenvalue"` — *Unverified: no doc comment*
<a id="member-iterations"></a>
- `readonly iterations: number` — *Unverified: no doc comment*
<a id="member-freedofs"></a>
- `readonly freeDofs: number` — *Unverified: no doc comment*
<a id="member-nonzeros"></a>
- `readonly nonzeros: number` — *Unverified: no doc comment*
<a id="member-blocksize"></a>
- `readonly blockSize: number` — *Unverified: no doc comment*
<a id="member-maxsubspace"></a>
- `readonly maxSubspace: number` — Largest projected eigenproblem solved.
<a id="member-shift"></a>
- `readonly shift: number` — Shift in 1/s² applied only to the preconditioner.
<a id="member-residuals"></a>
- `readonly residuals: readonly number[]` — Residual norms scaled by the mass diagonal, with bounds in frequency order.
<a id="member-tolerances"></a>
- `readonly tolerances: readonly number[]` — *Unverified: no doc comment*

## See Also

[`SparseModeError`](SparseModeError.md) · [`SparseModeOptions`](SparseModeOptions.md) · [`sparseStructureModes`](sparseStructureModes.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/sparse-modes.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/sparse-modes.ts#L21)

<!-- END GENERATED -->
