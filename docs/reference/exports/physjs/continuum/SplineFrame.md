[PhysJS Reference](../../index.md) / [Continuum](index.md) / SplineFrame

# SplineFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spline-element.ts:274`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/spline-element.ts#L274)

**Usage**

```ts
interface SplineFrame
```

Geometry and basis data at a point of an elastic or plastic span.

## Import

```ts
import type { SplineFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SplineFrame
```

## Public Members

<a id="member-position"></a>
- `position: number[]` — *Unverified: no doc comment*
<a id="member-axes"></a>
- `axes: number[][]` — Local X,Y,Z directors in world coordinates.
<a id="member-derivative"></a>
- `derivative: number[]` — Current tangent divided by reference arc length, dr/ds.
<a id="member-t"></a>
- `t: number` — *Unverified: no doc comment*
<a id="member-basis"></a>
- `basis: number[]` — *Unverified: no doc comment*
<a id="member-gradient"></a>
- `gradient: number[]` — Derivative with respect to reference arc length.
<a id="member-jacobian"></a>
- `jacobian: number` — Reference arc length derivative ds/dt in metres.

## See Also

[`spatialBeamSplineFrame`](spatialBeamSplineFrame.md) · [`spatialBeamSplineLoad`](spatialBeamSplineLoad.md) · [`SplineStation`](SplineStation.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spline-element.ts#L274`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/spline-element.ts#L274)

<!-- END GENERATED -->
