[PhysJS Reference](../../index.md) / [Continuum](index.md) / SplineStation

# SplineStation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spline-element.ts:26`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spline-element.ts#L26)

**Usage**

```ts
interface SplineStation
```

Material state at one Gauss station of a spline span.

## Import

```ts
import type { SplineStation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SplineStation
```

## Public Members

<a id="member-position"></a>
- `position: number[]` — World-space point and material directors.
<a id="member-axes"></a>
- `axes: number[][]` — *Unverified: no doc comment*
<a id="member-cosserat"></a>
- `cosserat: CosseratResponse` — *Unverified: no doc comment*
<a id="member-t"></a>
- `t: number` — *Unverified: no doc comment*
<a id="member-basis"></a>
- `basis: number[]` — *Unverified: no doc comment*
<a id="member-gradient"></a>
- `gradient: number[]` — Derivative with respect to reference arc length.
<a id="member-weight"></a>
- `weight: number` — Quadrature weight including the line Jacobian, in metres.
<a id="member-jacobian"></a>
- `jacobian: number` — Reference arc length derivative ds/dt in metres.

## See Also

[`spatialBeamSplineFrame`](spatialBeamSplineFrame.md) · [`spatialBeamSplineLoad`](spatialBeamSplineLoad.md) · [`SplineFrame`](SplineFrame.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spline-element.ts#L26`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/spline-element.ts#L26)

<!-- END GENERATED -->
