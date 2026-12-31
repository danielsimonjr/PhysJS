[PhysJS Reference](../../index.md) / [Continuum](index.md) / FpmSpatialElement

# FpmSpatialElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-fpm.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/beam-fpm.ts#L42)

**Usage**

```ts
interface FpmSpatialElement
```

FPM beam with optional distributed mass in the rotating section frames.

## Import

```ts
import type { FpmSpatialElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FpmSpatialElement
```

## Public Members

<a id="member-plasticity"></a>
- `readonly plasticity?: CosseratPlasticity` — Six independent yield limits on the coupled section resultants.
<a id="member-endplasticity"></a>
- `readonly endPlasticity?: Partial<CosseratPlasticity>` — Override limits and hardening at end B. Each entry varies linearly.
<a id="member-historyrule"></a>
- `readonly historyRule?: "converged" | "velocity-predictor"` — Optional free-velocity excursion before the converged endpoint update. Has no effect on static loading. Requires plasticity.
<a id="member-massrule"></a>
- `readonly massRule?: "consistent" | "lumped"` — By default, lump by the selected massLumping rule.
<a id="member-velocityrule"></a>
- `readonly velocityRule?: "chrono-10" | "objective"` — Objective station velocities by default. 'chrono-10' transports reference operators with the chord and mean Y director. On a bent member that convention can damp a rigid spin.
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

[`FpmBeamElement`](FpmBeamElement.md) · [`FpmBeamSection`](FpmBeamSection.md) · [`FpmFrameElement`](FpmFrameElement.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-fpm.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/beam-fpm.ts#L42)

<!-- END GENERATED -->
