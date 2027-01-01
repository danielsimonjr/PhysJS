[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseSpatialBeam

# SparseSpatialBeam

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-beam.ts:244`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/spatial-beam.ts#L244)

**Usage**

```ts
interface SparseSpatialBeam
```

Spatial beam model with a sparse tangent matrix.

## Import

```ts
import type { SparseSpatialBeam } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseSpatialBeam
```

## Public Members

<a id="member-type"></a>
- `readonly type: "sparse-spatial-beam"` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation: Float64Array<ArrayBufferLike>` — World rotations relative to the reference geometry, scalar-first unit quaternions.
<a id="member-mass"></a>
- `readonly mass: Float64Array<ArrayBufferLike>` — Nodal masses and reference rotary diagonal components, six per node.
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — xyz triples in metres.
<a id="member-elements"></a>
- `readonly elements: readonly SpatialMember[]` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-previousload"></a>
- `readonly previousLoad: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-prescribed"></a>
- `readonly prescribed: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-facestate"></a>
- `readonly faceState?: SpatialFaceTies` — *Unverified: no doc comment*
<a id="member-plastichistory"></a>
- `readonly plasticHistory: Float64Array<ArrayBufferLike>` — Signed then accumulated history per plastic station. Six pairs or one pair per fiber.
<a id="member-rotaryproducts"></a>
- `readonly rotaryProducts?: Float64Array<ArrayBufferLike>` — Optional reference rotary off-diagonals xy, yz, zx per node.
<a id="member-eccentric"></a>
- `readonly eccentric?: { readonly firstMoments: Float64Array; readonly gravity: Float64Array; readonly previousGravity: Float64Array; }` — For beams with mass offsets, gravity is an independent world acceleration acting at the moving centroids. The load array holds nodal actions only.
<a id="member-localtorque"></a>
- `readonly localTorque: Float64Array<ArrayBufferLike>` — Three follower torque components per node.
<a id="member-previoustorque"></a>
- `readonly previousTorque: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-previoustarget"></a>
- `readonly previousTarget: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-rotaryrule"></a>
- `readonly rotaryRule?: "world" | "chrono-10"` — *Unverified: no doc comment*
<a id="member-bushings"></a>
- `readonly bushings?: readonly BeamBushingData[]` — *Unverified: no doc comment*
<a id="member-sliderstate"></a>
- `readonly sliderState?: BeamSliderData` — *Unverified: no doc comment*
<a id="member-wrenchstate"></a>
- `readonly wrenchState?: SpatialWrenchState` — *Unverified: no doc comment*
<a id="member-lumpedremainder"></a>
- `readonly lumpedRemainder?: LumpedInertia[]` — Independent nodal masses outside the distributed inertia integrals. Present only when at least one span has consistent mass.

## See Also

[`createSparseSpatialBeam`](createSparseSpatialBeam.md) · [`createSpatialBeam`](createSpatialBeam.md) · [`solveSparseSpatialBeam`](solveSparseSpatialBeam.md) · [`solveSpatialBeam`](solveSpatialBeam.md) · [`sparseSpatialBeamResponse`](sparseSpatialBeamResponse.md) · [`SparseSpatialBeamResponse`](SparseSpatialBeamResponse-interface-2.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-beam.ts#L244`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/spatial-beam.ts#L244)

<!-- END GENERATED -->
