[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseModeOptions

# SparseModeOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/sparse-modes.ts:7`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/sparse-modes.ts#L7)

**Usage**

```ts
interface SparseModeOptions
```

Controls for the sparse vibration mode solver.

## Import

```ts
import type { SparseModeOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseModeOptions
```

## Public Members

<a id="member-blocksize"></a>
- `readonly blockSize?: number` — Number of Ritz vectors retained between iterations, at least the requested count.
<a id="member-maxiterations"></a>
- `readonly maxIterations?: number` — Maximum number of subspace expansions. Defaults to 160.
<a id="member-relativetolerance"></a>
- `readonly relativeTolerance?: number` — Relative to squared angular frequency. Defaults to 1e-7.
<a id="member-absolutetolerance"></a>
- `readonly absoluteTolerance?: number` — Residual scaled by the inverse square root of the mass diagonal, in 1/s². Defaults to 128 times machine epsilon times the matrix infinity norm.
<a id="member-preconditioner"></a>
- `readonly preconditioner?: "ic0" | "jacobi" | "none"` — Incomplete Cholesky with zero fill, diagonal scaling or no preconditioning.

## See Also

[`SparseModeError`](SparseModeError.md) · [`SparseModeReport`](SparseModeReport.md) · [`sparseStructureModes`](sparseStructureModes.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/sparse-modes.ts#L7`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/sparse-modes.ts#L7)

<!-- END GENERATED -->
