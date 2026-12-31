[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialBeamSliderResult

# SpatialBeamSliderResult

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-slider.ts:50`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/beam-slider.ts#L50)

**Usage**

```ts
interface SpatialBeamSliderResult
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SpatialBeamSliderResult } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialBeamSliderResult
```

## Public Members

<a id="member-element"></a>
- `readonly element: number` — Compiled element index, span coordinate and original knot parameter.
<a id="member-t"></a>
- `readonly t: number` — *Unverified: no doc comment*
<a id="member-parameter"></a>
- `readonly parameter: number` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: V` — Last accepted outlet position and actual point on the beam, world m.
<a id="member-point"></a>
- `readonly point: V` — *Unverified: no doc comment*
<a id="member-tangent"></a>
- `readonly tangent: V` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset: V` — Point minus outlet, in local outlet axes.
<a id="member-force"></a>
- `readonly force: V` — World force on beam and opposite force and moment on the support, reduced to the prescribed outlet (N and N m).
<a id="member-reaction"></a>
- `readonly reaction: V` — *Unverified: no doc comment*
<a id="member-moment"></a>
- `readonly moment: V` — *Unverified: no doc comment*
<a id="member-frame"></a>
- `readonly frame?: number` — Optional carrier node and reaction couple about its center in world axes.
<a id="member-framemoment"></a>
- `readonly frameMoment?: V` — *Unverified: no doc comment*
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — World forces on active controls, in element order.
<a id="member-forces"></a>
- `readonly forces: V[]` — *Unverified: no doc comment*

## See Also

[`BeamSliderData`](BeamSliderData.md) · [`setSpatialBeamSlider`](setSpatialBeamSlider.md) · [`spatialBeamSlider`](spatialBeamSlider.md) · [`SpatialBeamSlider`](SpatialBeamSlider-interface-2.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-slider.ts#L50`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/beam-slider.ts#L50)

<!-- END GENERATED -->
