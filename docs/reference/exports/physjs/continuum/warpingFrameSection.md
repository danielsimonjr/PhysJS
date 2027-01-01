[PhysJS Reference](../../index.md) / [Continuum](index.md) / warpingFrameSection

# warpingFrameSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:690`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/warping-frame.ts#L690)

**Usage**

```ts
warpingFrameSection(frame, element, t, sectorialCoordinate?)
```

Sample a section at fractional distance t. The sectorial coordinate is in m², signed relative to the warping function at A.

## Import

```ts
import { warpingFrameSection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function warpingFrameSection(frame: Model, element: number, t: number, sectorialCoordinate?: number): WarpingSectionResult
```

## See Also

[`createSparseWarpingFrame`](createSparseWarpingFrame.md) · [`createWarpingFrame`](createWarpingFrame.md) · [`FpmWarpingElement`](FpmWarpingElement.md) · [`setWarpingFrameLoads`](setWarpingFrameLoads.md) · [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) · [`solveWarpingFrame`](solveWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-frame.ts#L690`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/warping-frame.ts#L690)

<!-- END GENERATED -->
