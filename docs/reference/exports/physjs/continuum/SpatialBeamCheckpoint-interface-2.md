[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialBeamCheckpoint

# SpatialBeamCheckpoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-checkpoint.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/beam-checkpoint.ts#L27)

**Usage**

```ts
interface SpatialBeamCheckpoint
```

JSON-safe state of a spatial beam. Fixed geometry is checked on restore.

## Import

```ts
import type { SpatialBeamCheckpoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialBeamCheckpoint
```

## Public Members

<a id="member-version"></a>
- `readonly version: 1` — *Unverified: no doc comment*
<a id="member-reference"></a>
- `readonly reference: string` — *Unverified: no doc comment*
<a id="member-time"></a>
- `readonly time: number` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity?: readonly number[]` — Independent centroidal gravity fields for members with mass offsets.
<a id="member-previousgravity"></a>
- `readonly previousGravity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-slidertarget"></a>
- `readonly sliderTarget?: readonly number[]` — *Unverified: no doc comment*
<a id="member-previousslider"></a>
- `readonly previousSlider?: readonly number[]` — *Unverified: no doc comment*
<a id="member-wrenchtarget"></a>
- `readonly wrenchTarget?: readonly number[]` — *Unverified: no doc comment*
<a id="member-previouswrench"></a>
- `readonly previousWrench?: readonly number[]` — *Unverified: no doc comment*
<a id="member-wrenchat"></a>
- `readonly wrenchAt?: readonly number[]` — *Unverified: no doc comment*
<a id="member-previouswrenchat"></a>
- `readonly previousWrenchAt?: readonly number[]` — *Unverified: no doc comment*
<a id="member-facemultipliers"></a>
- `readonly faceMultipliers?: readonly number[]` — *Unverified: no doc comment*
<a id="member-slidermultipliers"></a>
- `readonly sliderMultipliers?: readonly number[]` — *Unverified: no doc comment*

## See Also

[`restoreSpatialBeam`](restoreSpatialBeam.md) · [`spatialBeamCheckpoint`](spatialBeamCheckpoint.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-checkpoint.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/beam-checkpoint.ts#L27)

<!-- END GENERATED -->
