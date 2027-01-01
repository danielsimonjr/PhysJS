[PhysJS Reference](../../index.md) / [Continuum](index.md) / WarpingFrameOptions

# WarpingFrameOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/warping-frame.ts#L80)

**Usage**

```ts
interface WarpingFrameOptions
```

Linear frame with restrained warping, consistent mass and optional damping.

## Import

```ts
import type { WarpingFrameOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WarpingFrameOptions
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly WarpingFrameNode[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly WarpingBeamElement[]` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — *Unverified: no doc comment*

## See Also

[`createSparseWarpingFrame`](createSparseWarpingFrame.md) · [`createWarpingFrame`](createWarpingFrame.md) · [`FpmWarpingElement`](FpmWarpingElement.md) · [`setWarpingFrameLoads`](setWarpingFrameLoads.md) · [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) · [`solveWarpingFrame`](solveWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-frame.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/warping-frame.ts#L80)

<!-- END GENERATED -->
