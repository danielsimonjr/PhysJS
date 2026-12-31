[PhysJS Reference](../../index.md) / [Continuum](index.md) / SplineShape

# SplineShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spline-geometry.ts:28`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/spline-geometry.ts#L28)

**Usage**

```ts
interface SplineShape
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SplineShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SplineShape
```

## Public Members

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

[`BeamSpline`](BeamSpline.md) · [`SplineSpan`](SplineSpan.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spline-geometry.ts#L28`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/spline-geometry.ts#L28)

<!-- END GENERATED -->
