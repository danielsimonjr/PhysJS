[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseFinitePlastic

# SparseFinitePlastic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/finite-plastic.ts:90`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/finite-plastic.ts#L90)

**Usage**

```ts
interface SparseFinitePlastic
```

Finite plasticity model with a sparse tangent matrix.

## Import

```ts
import type { SparseFinitePlastic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseFinitePlastic
```

## Public Members

<a id="member-type"></a>
- `readonly type: "sparse-finite-plastic"` — *Unverified: no doc comment*
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: Float64Array<ArrayBufferLike>` — Equal-share mass per vertex including point masses. The three extra slots per curvature brick have zero translational mass.
<a id="member-massmatrix"></a>
- `readonly massMatrix?: CsrMatrix` — Full generalized inertia when massModel is consistent, including constrained rows and curvature coupling.
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*
<a id="member-materials"></a>
- `readonly materials: readonly ResolvedPlasticMaterial[]` — *Unverified: no doc comment*
<a id="member-prescribed"></a>
- `readonly prescribed: Float64Array<ArrayBufferLike>` — Target displacements at fixed coordinates for the next solve.
<a id="member-previousload"></a>
- `readonly previousLoad: Float64Array<ArrayBufferLike>` — Last accepted loads, used as the start of the next static ramp.
<a id="member-forcevolume"></a>
- `readonly forceVolume?: FinitePlasticForceVolume` — The current-volume convention changes internal forces and their tangent only.
<a id="member-elements"></a>
- `readonly elements: readonly Cell[]` — *Unverified: no doc comment*
<a id="member-history"></a>
- `history: readonly FinitePlasticHistory[]` — *Unverified: no doc comment*

## See Also

[`createFinitePlastic`](createFinitePlastic.md) · [`createSparseFinitePlastic`](createSparseFinitePlastic.md) · [`FinitePlastic`](FinitePlastic.md) · [`FinitePlasticElementResponse`](FinitePlasticElementResponse.md) · [`FinitePlasticForceVolume`](FinitePlasticForceVolume.md) · [`FinitePlasticHistory`](FinitePlasticHistory.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/finite-plastic.ts#L90`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/finite-plastic.ts#L90)

<!-- END GENERATED -->
