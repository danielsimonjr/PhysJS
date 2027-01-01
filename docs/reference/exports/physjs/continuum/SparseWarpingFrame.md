[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseWarpingFrame

# SparseWarpingFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:152`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/warping-frame.ts#L152)

**Usage**

```ts
interface SparseWarpingFrame
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SparseWarpingFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseWarpingFrame
```

## Public Members

<a id="member-type"></a>
- `readonly type: "sparse-warping-frame"` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: CsrMatrix` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: CsrMatrix` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly Member[]` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — Nodal forces, moments and bimoments including equivalent member loads.
<a id="member-displacement"></a>
- `readonly displacement: Float64Array<ArrayBufferLike>` — Translation (m), rotation (rad) and section twist derivative (1/m).
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*

## See Also

[`createSparseWarpingFrame`](createSparseWarpingFrame.md) · [`createWarpingFrame`](createWarpingFrame.md) · [`FpmWarpingElement`](FpmWarpingElement.md) · [`setWarpingFrameLoads`](setWarpingFrameLoads.md) · [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) · [`solveWarpingFrame`](solveWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-frame.ts#L152`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/warping-frame.ts#L152)

<!-- END GENERATED -->
