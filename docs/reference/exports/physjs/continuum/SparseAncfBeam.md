[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseAncfBeam

# SparseAncfBeam

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:88`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/ancf-beam.ts#L88)

**Usage**

```ts
interface SparseAncfBeam
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SparseAncfBeam } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseAncfBeam
```

## Public Members

<a id="member-type"></a>
- `readonly type: "sparse-ancf-beam"` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: Float64Array<ArrayBufferLike>` — Diagonal of the consistent mass matrix.
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly AncfBeamMember[]` — *Unverified: no doc comment*
<a id="member-massmatrix"></a>
- `readonly massMatrix: CsrMatrix` — Full generalized inertia when massModel is consistent, including constrained rows and curvature coupling.
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-dofspernode"></a>
- `readonly dofsPerNode: 12 | 9` — *Unverified: no doc comment*
<a id="member-totalmass"></a>
- `readonly totalMass: number` — *Unverified: no doc comment*
<a id="member-previousload"></a>
- `readonly previousLoad: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-prescribed"></a>
- `readonly prescribed: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-interpolation"></a>
- `readonly interpolation: "hermite" | "quadratic"` — *Unverified: no doc comment*

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L88`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/ancf-beam.ts#L88)

<!-- END GENERATED -->
