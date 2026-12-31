[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialBeamResponse

# SpatialBeamResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-beam.ts:225`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/spatial-beam.ts#L225)

**Usage**

```ts
interface SpatialBeamResponse
```

Computed response of a spatial beam.

## Import

```ts
import type { SpatialBeamResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialBeamResponse
```

## Public Members

<a id="member-bushings"></a>
- `readonly bushings?: SpatialBeamBushingResult[]` — Elastic bushing loads, excluding damping.
<a id="member-elastic"></a>
- `readonly elastic: number` — *Unverified: no doc comment*
<a id="member-kinetic"></a>
- `readonly kinetic: number` — *Unverified: no doc comment*
<a id="member-hardening"></a>
- `readonly hardening: number` — Recoverable hardening energy.
<a id="member-dissipated"></a>
- `readonly dissipated: number` — Irreversible increment and total plastic dissipation, in J.
<a id="member-dissipation"></a>
- `readonly dissipation: number` — *Unverified: no doc comment*
<a id="member-plastichistory"></a>
- `readonly plasticHistory: Float64Array<ArrayBufferLike>` — Trial plastic state. Evaluation does not advance the beam.
<a id="member-internal"></a>
- `readonly internal: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-tangent"></a>
- `readonly tangent: number[][]` — Derivative of world forces and moments with respect to spatial increments.
<a id="member-elements"></a>
- `readonly elements: SpatialMemberResult[]` — *Unverified: no doc comment*

## See Also

[`createSparseSpatialBeam`](createSparseSpatialBeam.md) · [`createSpatialBeam`](createSpatialBeam.md) · [`solveSparseSpatialBeam`](solveSparseSpatialBeam.md) · [`solveSpatialBeam`](solveSpatialBeam.md) · [`SparseSpatialBeam`](SparseSpatialBeam.md) · [`sparseSpatialBeamResponse`](sparseSpatialBeamResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-beam.ts#L225`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/spatial-beam.ts#L225)

<!-- END GENERATED -->
