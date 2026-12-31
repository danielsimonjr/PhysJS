[PhysJS Reference](../../index.md) / [Continuum](index.md) / Solid

# Solid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/solid.ts:70`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/solid.ts#L70)

**Usage**

```ts
interface Solid
```

A total Lagrangian mesh. Displacements and loads are measured in world axes.

## Import

```ts
import type { Solid } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Solid
```

## Public Members

<a id="member-type"></a>
- `readonly type: "solid"` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly (StructuralElement & { readonly mooneyRivlin?: MooneyRivlinMaterial; })[]` — Resolved material constants on each Mooney–Rivlin volume element.
<a id="member-material"></a>
- `readonly material: SolidMaterial` — *Unverified: no doc comment*
<a id="member-corotation"></a>
- `readonly corotation?: SolidCorotation` — *Unverified: no doc comment*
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
<a id="member-massmatrix"></a>
- `readonly massMatrix?: CsrMatrix` — Full generalized inertia when massModel is consistent, including constrained rows and curvature coupling.
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*

## See Also

[`chronoHexaEASForces`](chronoHexaEASForces.md) · [`createSolid`](createSolid.md) · [`createSparseSolid`](createSparseSolid.md) · [`SolidCorotation`](SolidCorotation.md) · [`SolidElementResponse`](SolidElementResponse.md) · [`SolidMaterial`](SolidMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/solid.ts#L70`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/solid.ts#L70)

<!-- END GENERATED -->
