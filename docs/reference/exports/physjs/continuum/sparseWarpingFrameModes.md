[PhysJS Reference](../../index.md) / [Continuum](index.md) / sparseWarpingFrameModes

# sparseWarpingFrameModes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:610`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/warping-frame.ts#L610)

**Usage**

```ts
sparseWarpingFrameModes(frame, count, options?)
```

The default preconditioner retains the full skyline for narrow frame chains. Explicit preconditioner settings override this choice.

## Import

```ts
import { sparseWarpingFrameModes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function sparseWarpingFrameModes(frame: SparseWarpingFrame, count: number, options?: SparseModeOptions): { modes: StructuralMode[]; report: SparseModeReport; }
```

## See Also

[`createSparseWarpingFrame`](createSparseWarpingFrame.md) · [`createWarpingFrame`](createWarpingFrame.md) · [`FpmWarpingElement`](FpmWarpingElement.md) · [`setWarpingFrameLoads`](setWarpingFrameLoads.md) · [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) · [`solveWarpingFrame`](solveWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-frame.ts#L610`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/warping-frame.ts#L610)

<!-- END GENERATED -->
