[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseWagnerFrame

# SparseWagnerFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/wagner-frame.ts:96`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/wagner-frame.ts#L96)

**Usage**

```ts
interface SparseWagnerFrame
```

Sparse Newton solve and CSR operators.

## Import

```ts
import type { SparseWagnerFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseWagnerFrame
```

## Public Members

<a id="member-type"></a>
- `readonly type: "sparse-wagner-frame"` — *Unverified: no doc comment*
<a id="member-previousload"></a>
- `readonly previousLoad: Float64Array<ArrayBufferLike>` — Applied nodal load at the last accepted state, including line loads.
<a id="member-prescribed"></a>
- `readonly prescribed: Float64Array<ArrayBufferLike>` — Translation, rotation and warping slope targets at constrained DOFs.
<a id="member-wagner"></a>
- `readonly wagner: readonly Coefficients[]` — Per-member Wagner rigidities and exact linear strain-displacement rows.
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
<a id="member-stiffness"></a>
- `readonly stiffness: CsrMatrix` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: CsrMatrix` — *Unverified: no doc comment*

## See Also

[`createSparseWagnerFrame`](createSparseWagnerFrame.md) · [`createWagnerFrame`](createWagnerFrame.md) · [`setWagnerFrameLoads`](setWagnerFrameLoads.md) · [`solveSparseWagnerFrame`](solveSparseWagnerFrame.md) · [`solveWagnerFrame`](solveWagnerFrame.md) · [`sparseWagnerFrameResponse`](sparseWagnerFrameResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/wagner-frame.ts#L96`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/wagner-frame.ts#L96)

<!-- END GENERATED -->
