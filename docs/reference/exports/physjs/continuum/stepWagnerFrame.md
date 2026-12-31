[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepWagnerFrame

# stepWagnerFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/wagner-frame.ts:285`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/wagner-frame.ts#L285)

**Usage**

```ts
stepWagnerFrame(s, dt, options)
```

Implicit backward Euler with consistent inertia.

## Import

```ts
import { stepWagnerFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepWagnerFrame(s: WagnerFrame, dt: number, options?: SolidSolverOptions): SolidSolveResult
```

## See Also

[`createSparseWagnerFrame`](createSparseWagnerFrame.md) · [`createWagnerFrame`](createWagnerFrame.md) · [`setWagnerFrameLoads`](setWagnerFrameLoads.md) · [`solveSparseWagnerFrame`](solveSparseWagnerFrame.md) · [`solveWagnerFrame`](solveWagnerFrame.md) · [`SparseWagnerFrame`](SparseWagnerFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/wagner-frame.ts#L285`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/wagner-frame.ts#L285)

<!-- END GENERATED -->
