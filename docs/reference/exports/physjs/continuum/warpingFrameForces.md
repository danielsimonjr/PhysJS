[PhysJS Reference](../../index.md) / [Continuum](index.md) / warpingFrameForces

# warpingFrameForces

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:659`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/continuum/warping-frame.ts#L659)

**Usage**

```ts
warpingFrameForces(frame)
```

Local nodal resultants (force, moment, bimoment) with consistent self-weight and distributed loads removed.

## Import

```ts
import { warpingFrameForces } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function warpingFrameForces(frame: Model): Float64Array[]
```

## See Also

[`createSparseWarpingFrame`](createSparseWarpingFrame.md) · [`createWarpingFrame`](createWarpingFrame.md) · [`FpmWarpingElement`](FpmWarpingElement.md) · [`setWarpingFrameLoads`](setWarpingFrameLoads.md) · [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) · [`solveWarpingFrame`](solveWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-frame.ts#L659`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/continuum/warping-frame.ts#L659)

<!-- END GENERATED -->
