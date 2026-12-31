[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepSparseTriangleShell

# stepSparseTriangleShell

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/triangle-shell.ts:704`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/triangle-shell.ts#L704)

**Usage**

```ts
stepSparseTriangleShell(s, dt, options)
```

Implicit Euler with a sparse reduced system.

## Import

```ts
import { stepSparseTriangleShell } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepSparseTriangleShell(s: SparseTriangleShell, dt: number, options?: SparseSpatialSolverOptions): { linear: SpatialLinearReport[]; iterations: number; backtracks: number; residual: number; }
```

## See Also

[`createSparseTriangleShell`](createSparseTriangleShell.md) · [`createTriangleShell`](createTriangleShell.md) · [`solveSparseTriangleShell`](solveSparseTriangleShell.md) · [`solveTriangleShell`](solveTriangleShell.md) · [`SparseTriangleShell`](SparseTriangleShell.md) · [`sparseTriangleShellLoadResponse`](sparseTriangleShellLoadResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/triangle-shell.ts#L704`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/triangle-shell.ts#L704)

<!-- END GENERATED -->
