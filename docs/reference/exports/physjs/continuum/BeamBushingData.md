[PhysJS Reference](../../index.md) / [Continuum](index.md) / BeamBushingData

# BeamBushingData

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-bushing.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/beam-bushing.ts#L39)

**Usage**

```ts
interface BeamBushingData
```

Immutable local bushing law and its two attachment offsets.

## Import

```ts
import type { BeamBushingData } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BeamBushingData
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly [number, number]` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation: readonly number[]` — *Unverified: no doc comment*
<a id="member-offseta"></a>
- `readonly offsetA: readonly number[]` — *Unverified: no doc comment*
<a id="member-offsetb"></a>
- `readonly offsetB: readonly number[]` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: Matrix` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: Matrix` — *Unverified: no doc comment*
<a id="member-preload"></a>
- `readonly preload: readonly number[]` — *Unverified: no doc comment*
<a id="member-convention"></a>
- `readonly convention: "energy" | "chrono-10"` — *Unverified: no doc comment*
<a id="member-angular"></a>
- `readonly angular: boolean` — *Unverified: no doc comment*
<a id="member-damped"></a>
- `readonly damped: boolean` — *Unverified: no doc comment*

## See Also

[`SpatialBeamBushing`](SpatialBeamBushing.md) · [`spatialBeamBushingForces`](spatialBeamBushingForces.md) · [`SpatialBeamBushingResult`](SpatialBeamBushingResult.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-bushing.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/beam-bushing.ts#L39)

<!-- END GENERATED -->
