[PhysJS Reference](../../index.md) / [Continuum](index.md) / BeamSpline

# BeamSpline

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spline-geometry.ts:9`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/spline-geometry.ts#L9)

**Usage**

```ts
interface BeamSpline
```

An open clamped B-spline through the element's control net.

## Import

```ts
import type { BeamSpline } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BeamSpline
```

## Public Members

<a id="member-degree"></a>
- `readonly degree: 2 | 3 | 4` — Quadratic, cubic or quartic.
<a id="member-knots"></a>
- `readonly knots?: readonly number[]` — Full knot sequence. Omit for uniform, unit-domain knot spacing.
<a id="member-referencerotations"></a>
- `readonly referenceRotations?: readonly (readonly number[])[]` — One scalar-first unit quaternion per control point. Rotates the common chord/up reference basis in world coordinates.
<a id="member-integration"></a>
- `readonly integration?: "full" | "reduced"` — Gauss stations per span. Reduced uses degree, full uses degree+1.
<a id="member-rotationrule"></a>
- `readonly rotationRule?: "cumulative" | "span-log"` — Default cumulative interpolation preserves continuity across spans. 'span-log' uses the first active control as in Chrono 10.
<a id="member-massrule"></a>
- `readonly massRule?: "consistent" | "integrated" | "equal"` — Row sums of the integrated mass by default. Equal divides each span among its active controls as in the lumped native model. Consistent integrates the velocity field including control couplings.

## See Also

[`SplineShape`](SplineShape.md) · [`SplineSpan`](SplineSpan.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spline-geometry.ts#L9`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/spline-geometry.ts#L9)

<!-- END GENERATED -->
