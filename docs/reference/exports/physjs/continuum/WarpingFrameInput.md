[PhysJS Reference](../../index.md) / [Continuum](index.md) / WarpingFrameInput

# WarpingFrameInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:103`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/warping-frame.ts#L103)

**Usage**

```ts
interface WarpingFrameInput
```

A warping frame may mix ordinary and fully coupled members.

## Import

```ts
import type { WarpingFrameInput } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WarpingFrameInput
```

## Public Members

<a id="member-elements"></a>
- `readonly elements: readonly (WarpingBeamElement | FpmWarpingElement)[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-nodes"></a>
- `readonly nodes: readonly WarpingFrameNode[]` — *Unverified: no doc comment*

## See Also

[`createSparseWarpingFrame`](createSparseWarpingFrame.md) · [`createWarpingFrame`](createWarpingFrame.md) · [`FpmWarpingElement`](FpmWarpingElement.md) · [`setWarpingFrameLoads`](setWarpingFrameLoads.md) · [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) · [`solveWarpingFrame`](solveWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-frame.ts#L103`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/warping-frame.ts#L103)

<!-- END GENERATED -->
