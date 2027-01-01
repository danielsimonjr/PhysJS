[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseStructure

# SparseStructure

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/structure.ts:153`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/structure.ts#L153)

**Usage**

```ts
interface SparseStructure
```

Sparse structural system and its state.

## Import

```ts
import type { SparseStructure } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseStructure
```

## Public Members

<a id="member-type"></a>
- `readonly type: "sparse-structure"` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: CsrMatrix` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: Float64Array<ArrayBufferLike>` — Equal-share mass per vertex including point masses. The three extra slots per curvature brick have zero translational mass.
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly StructuralElement[]` — *Unverified: no doc comment*
<a id="member-massmatrix"></a>
- `readonly massMatrix?: CsrMatrix` — Full generalized inertia when massModel is consistent, including constrained rows and curvature coupling.
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*

## See Also

[`createSparseStructure`](createSparseStructure.md) · [`createStructure`](createStructure.md) · [`elementStress`](elementStress.md) · [`ElementStress`](ElementStress-type-2.md) · [`HexaCurvature`](HexaCurvature-interface-2.md) · [`HexaElement`](HexaElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/structure.ts#L153`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/structure.ts#L153)

<!-- END GENERATED -->
