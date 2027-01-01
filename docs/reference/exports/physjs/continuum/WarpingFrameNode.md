[PhysJS Reference](../../index.md) / [Continuum](index.md) / WarpingFrameNode

# WarpingFrameNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-frame.ts:44`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/warping-frame.ts#L44)

**Usage**

```ts
interface WarpingFrameNode
```

Seven DOFs per node. The final scalar is twist per reference length.

## Import

```ts
import type { WarpingFrameNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WarpingFrameNode
```

## Public Members

<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Seven flags. The seventh restrains warping independently of twist.
<a id="member-load"></a>
- `readonly load?: readonly number[]` — World force and moment, then generalized bimoment (N m²).
<a id="member-warpingspring"></a>
- `readonly warpingSpring?: number` — Elastic restraint against warping in N m³. Zero by default.
<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass?: number` — Optional point mass (kg) and principal moments about world axes (kg m²).
<a id="member-inertia"></a>
- `readonly inertia?: readonly number[]` — *Unverified: no doc comment*

## See Also

[`createSparseWarpingFrame`](createSparseWarpingFrame.md) · [`createWarpingFrame`](createWarpingFrame.md) · [`FpmWarpingElement`](FpmWarpingElement.md) · [`setWarpingFrameLoads`](setWarpingFrameLoads.md) · [`solveSparseWarpingFrame`](solveSparseWarpingFrame.md) · [`solveWarpingFrame`](solveWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-frame.ts#L44`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/warping-frame.ts#L44)

<!-- END GENERATED -->
