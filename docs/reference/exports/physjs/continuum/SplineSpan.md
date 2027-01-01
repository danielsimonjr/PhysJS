[PhysJS Reference](../../index.md) / [Continuum](index.md) / SplineSpan

# SplineSpan

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spline-geometry.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/spline-geometry.ts#L39)

**Usage**

```ts
interface SplineSpan
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SplineSpan } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SplineSpan
```

## Public Members

<a id="member-member"></a>
- `member: number` — Source member in options.elements.
<a id="member-degree"></a>
- `degree: number` — *Unverified: no doc comment*
<a id="member-interval"></a>
- `interval: number[]` — Parametric interval in the original knot vector.
<a id="member-polynomials"></a>
- `polynomials: number[][]` — Coefficients for the local power basis on [0,1].
<a id="member-points"></a>
- `points: number[][]` — *Unverified: no doc comment*
<a id="member-rotations"></a>
- `rotations: number[][]` — *Unverified: no doc comment*
<a id="member-rotationrule"></a>
- `rotationRule: "cumulative" | "span-log"` — *Unverified: no doc comment*
<a id="member-stations"></a>
- `stations: SplineShape[]` — *Unverified: no doc comment*
<a id="member-reference"></a>
- `reference: number[][]` — *Unverified: no doc comment*
<a id="member-consistent"></a>
- `consistent?: DistributedInertia` — Independent full quadrature for distributed inertia.

## See Also

[`BeamSpline`](BeamSpline.md) · [`SplineShape`](SplineShape.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spline-geometry.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/spline-geometry.ts#L39)

<!-- END GENERATED -->
