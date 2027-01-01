[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialBeamSlider

# SpatialBeamSlider

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-slider.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/beam-slider.ts#L21)

**Usage**

```ts
interface SpatialBeamSlider
```

Two frictionless constraints, free to slide through a prescribed or node-mounted outlet.

## Import

```ts
import type { SpatialBeamSlider } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialBeamSlider
```

## Public Members

<a id="member-member"></a>
- `readonly member: number` — Index of the spline in options.elements, before span expansion.
<a id="member-frame"></a>
- `readonly frame?: number` — Optional separate node carrying the outlet. Its origin, inertia and angular degrees of freedom are part of the same spatial solve.
<a id="member-position"></a>
- `readonly position: readonly number[]` — Outlet location in reference world metres.
<a id="member-rotation"></a>
- `readonly rotation?: readonly number[]` — Reference scalar-first unit quaternion. Local X follows the guide axis.
<a id="member-rule"></a>
- `readonly rule?: "normal" | "chrono-10"` — Exact intersection with normal reactions by default. The native rule samples six points per span and constrains transverse velocity increments in dynamics.

## See Also

[`BeamSliderData`](BeamSliderData.md) · [`setSpatialBeamSlider`](setSpatialBeamSlider.md) · [`spatialBeamSlider`](spatialBeamSlider.md) · [`SpatialBeamSliderResult`](SpatialBeamSliderResult.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-slider.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/beam-slider.ts#L21)

<!-- END GENERATED -->
