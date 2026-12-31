[PhysJS Reference](../../index.md) / [Continuum](index.md) / BeamSliderData

# BeamSliderData

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-slider.ts:44`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/beam-slider.ts#L44)

**Usage**

```ts
interface BeamSliderData
```

Sliding support data. Target and previous positions are in reference world axes. Multipliers are in the Y and Z directions of each outlet (N).

## Import

```ts
import type { BeamSliderData } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BeamSliderData
```

## Public Members

<a id="member-guides"></a>
- `readonly guides: readonly Guide[]` — *Unverified: no doc comment*
<a id="member-target"></a>
- `readonly target: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-previous"></a>
- `readonly previous: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-multipliers"></a>
- `readonly multipliers: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*

## See Also

[`setSpatialBeamSlider`](setSpatialBeamSlider.md) · [`spatialBeamSlider`](spatialBeamSlider.md) · [`SpatialBeamSlider`](SpatialBeamSlider-interface-2.md) · [`SpatialBeamSliderResult`](SpatialBeamSliderResult.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-slider.ts#L44`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/beam-slider.ts#L44)

<!-- END GENERATED -->
