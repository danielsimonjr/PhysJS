[PhysJS Reference](../../index.md) / [Continuum](index.md) / solveSparseTriangleShell

# solveSparseTriangleShell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:691`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/triangle-shell.ts#L691)

**Usage**

```ts
solveSparseTriangleShell(s, options)
```

Assemble and factor the reduced sparse Newton system for each correction.

## Import

```ts
import { solveSparseTriangleShell } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function solveSparseTriangleShell(s: SparseTriangleShell, options?: SparseSpatialSolverOptions): { linear: SpatialLinearReport[]; iterations: number; backtracks: number; residual: number; }
```

## See Also

[`createSparseTriangleShell`](createSparseTriangleShell.md) · [`createTriangleShell`](createTriangleShell.md) · [`solveTriangleShell`](solveTriangleShell.md) · [`SparseTriangleShell`](SparseTriangleShell.md) · [`sparseTriangleShellLoadResponse`](sparseTriangleShellLoadResponse.md) · [`sparseTriangleShellModes`](sparseTriangleShellModes.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-shell.ts#L691`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/triangle-shell.ts#L691)

<!-- END GENERATED -->
