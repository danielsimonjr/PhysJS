[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepSparseWagnerFrame

# stepSparseWagnerFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/wagner-frame.ts:545`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/wagner-frame.ts#L545)

**Usage**

```ts
stepSparseWagnerFrame(s, dt, options?)
```

> **Unverified:** no doc comment in source.

## Import

```ts
import { stepSparseWagnerFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepSparseWagnerFrame(s: SparseWagnerFrame, dt: number, options?: SparseSpatialSolverOptions): { linear: SpatialLinearReport[]; iterations: number; backtracks: number; residual: number; }
```

## See Also

[`createSparseWagnerFrame`](createSparseWagnerFrame.md) · [`createWagnerFrame`](createWagnerFrame.md) · [`setWagnerFrameLoads`](setWagnerFrameLoads.md) · [`solveSparseWagnerFrame`](solveSparseWagnerFrame.md) · [`solveWagnerFrame`](solveWagnerFrame.md) · [`SparseWagnerFrame`](SparseWagnerFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/wagner-frame.ts#L545`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/wagner-frame.ts#L545)

<!-- END GENERATED -->
