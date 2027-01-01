[PhysJS Reference](../../index.md) / [Continuum](index.md) / PlanarBeam

# PlanarBeam

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/planar-beam.ts:64`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/planar-beam.ts#L64)

**Usage**

```ts
interface PlanarBeam
```

Assembled planar beam model.

## Import

```ts
import type { PlanarBeam } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PlanarBeam
```

## Public Members

<a id="member-type"></a>
- `readonly type: "planar-beam"` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — Reference x, y pairs. Other buffers use x, y, rotation triples.
<a id="member-elements"></a>
- `readonly elements: readonly Member[]` — *Unverified: no doc comment*
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: Float64Array<ArrayBufferLike>` — Diagonal translational masses in kg and rotary inertias in kg m².
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-previousload"></a>
- `readonly previousLoad: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-prescribed"></a>
- `readonly prescribed: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*

## See Also

[`createPlanarBeam`](createPlanarBeam.md) · [`createSparsePlanarBeam`](createSparsePlanarBeam.md) · [`PlanarBeamElement`](PlanarBeamElement.md) · [`PlanarBeamNode`](PlanarBeamNode.md) · [`PlanarBeamOptions`](PlanarBeamOptions.md) · [`planarBeamResponse`](planarBeamResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/planar-beam.ts#L64`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/planar-beam.ts#L64)

<!-- END GENERATED -->
