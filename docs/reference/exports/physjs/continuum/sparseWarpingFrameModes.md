[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseWarpingFrameModes

# sparseWarpingFrameModes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:610`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/warping-frame.ts#L610)

**Usage**

```ts
sparseWarpingFrameModes(frame, count, options)
```

The default preconditioner retains the full skyline for narrow frame chains. Explicit preconditioner settings override this choice.

## Import

```ts
import { sparseWarpingFrameModes } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function sparseWarpingFrameModes(frame: SparseWarpingFrame, count: number, options?: SparseModeOptions): { modes: StructuralMode[]; report: SparseModeReport; }
```

## See Also

[`createSparseWarpingFrame`](createSparseWarpingFrame.md) · [`createWarpingFrame`](createWarpingFrame.md) · [`FpmWarpingElement`](FpmWarpingElement.md) · [`setWarpingFrameLoads`](setWarpingFrameLoads.md) · [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) · [`solveWarpingFrame`](solveWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-frame.ts#L610`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/warping-frame.ts#L610)

<!-- END GENERATED -->
