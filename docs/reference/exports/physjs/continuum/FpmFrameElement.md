[PhysJS Reference](../../index.md) / [Continuum](index.md) / FpmFrameElement

# FpmFrameElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-fpm.ts:33`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/beam-fpm.ts#L33)

**Usage**

```ts
interface FpmFrameElement
```

Directional material damping in the local section axes.

## Import

```ts
import type { FpmFrameElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FpmFrameElement
```

## Public Members

<a id="member-dampingfactors"></a>
- `readonly dampingFactors?: readonly number[]` — Six nonnegative factors in square-root seconds, in rigidity order. The strain-rate law is diag(b) C diag(b). Defaults to zero.
<a id="member-enddampingfactors"></a>
- `readonly endDampingFactors?: readonly number[]` — Factors at end B. Defaults to the end A factors.
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-up"></a>
- `readonly up: readonly number[]` — *Unverified: no doc comment*
<a id="member-endsection"></a>
- `readonly endSection?: Partial<FpmBeamSection>` — Linearly interpolate matrix entries. Omitted matrices remain constant.
<a id="member-formulation"></a>
- `readonly formulation?: "chrono-10" | "equilibrated"` — Use equilibrated force interpolation (default) or the locally frozen cubic field and four-point integration of Chrono 10's tapered FPM beam.
<a id="member-rigiditymatrix"></a>
- `readonly rigidityMatrix: Matrix` — Symmetric positive definite 6x6, mapping axial strain, two engineering shears, twist rate and Y,Z curvatures to N,Vy,Vz,T,My,Mz.
<a id="member-massmatrix"></a>
- `readonly massMatrix: Matrix` — Symmetric 6x6 line inertia in [v, omega] order. Includes first moments and rotational inertia about the reference line, not the centroid.

## See Also

[`FpmBeamElement`](FpmBeamElement.md) · [`FpmBeamSection`](FpmBeamSection.md) · [`FpmSpatialElement`](FpmSpatialElement.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-fpm.ts#L33`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/beam-fpm.ts#L33)

<!-- END GENERATED -->
