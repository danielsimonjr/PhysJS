[PhysJS Reference](../../index.md) / [Continuum](index.md) / setWarpingFrameLoads

# setWarpingFrameLoads

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:634`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/warping-frame.ts#L634)

**Usage**

```ts
setWarpingFrameLoads(frame, element, loads)
```

Replace one member’s line loads, retaining self-weight, nodal loads and motion. Omitted load fields revert to zero. Pass {} to release.

## Import

```ts
import { setWarpingFrameLoads } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function setWarpingFrameLoads(frame: Model, element: number, loads: WarpingLineLoads): void
```

## See Also

[`createSparseWarpingFrame`](createSparseWarpingFrame.md) · [`createWarpingFrame`](createWarpingFrame.md) · [`FpmWarpingElement`](FpmWarpingElement.md) · [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) · [`solveWarpingFrame`](solveWarpingFrame.md) · [`SparseWarpingFrame`](SparseWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-frame.ts#L634`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/warping-frame.ts#L634)

<!-- END GENERATED -->
