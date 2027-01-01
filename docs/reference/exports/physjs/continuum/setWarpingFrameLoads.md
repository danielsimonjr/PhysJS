[PhysJS Reference](../../index.md) / [Continuum](index.md) / setWarpingFrameLoads

# setWarpingFrameLoads

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:634`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/warping-frame.ts#L634)

**Usage**

```ts
setWarpingFrameLoads(frame, element, loads)
```

Replace one member’s line loads, retaining self-weight, nodal loads and motion. Omitted load fields revert to zero. Pass {} to release.

## Import

```ts
import { setWarpingFrameLoads } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setWarpingFrameLoads(frame: Model, element: number, loads: WarpingLineLoads): void
```

## See Also

[`createSparseWarpingFrame`](createSparseWarpingFrame.md) · [`createWarpingFrame`](createWarpingFrame.md) · [`FpmWarpingElement`](FpmWarpingElement.md) · [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) · [`solveWarpingFrame`](solveWarpingFrame.md) · [`SparseWarpingFrame`](SparseWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-frame.ts#L634`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/warping-frame.ts#L634)

<!-- END GENERATED -->
