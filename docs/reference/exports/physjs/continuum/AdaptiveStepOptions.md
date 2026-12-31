[PhysJS Reference](../../index.md) / [Continuum](index.md) / AdaptiveStepOptions

# AdaptiveStepOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/adaptive.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/adaptive.ts#L80)

**Usage**

```ts
interface AdaptiveStepOptions
```

Error and step controls for adaptive integration.

## Import

```ts
import type { AdaptiveStepOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AdaptiveStepOptions
```

## Public Members

<a id="member-method"></a>
- `readonly method?: AdaptiveMethod` — Elastic models default to SDIRK2. Plasticity, cohesive damage and swept shell contact require backward Euler.
<a id="member-initialstep"></a>
- `readonly initialStep?: number` — Proposed macro step and limits in seconds.
<a id="member-minstep"></a>
- `readonly minStep?: number` — *Unverified: no doc comment*
<a id="member-maxstep"></a>
- `readonly maxStep?: number` — *Unverified: no doc comment*
<a id="member-maxattempts"></a>
- `readonly maxAttempts?: number` — Maximum number of accepted and rejected macro steps together.
<a id="member-relativetolerance"></a>
- `readonly relativeTolerance?: number` — Dimensionless local error tolerance. Defaults to 1e-3.
<a id="member-displacementtolerance"></a>
- `readonly displacementTolerance?: number` — Absolute floors in m or rad, m/s or rad/s, and dimensionless plastic strain.
<a id="member-velocitytolerance"></a>
- `readonly velocityTolerance?: number` — *Unverified: no doc comment*
<a id="member-straintolerance"></a>
- `readonly strainTolerance?: number` — Plastic strains and non-associated deviatoric work divided by the initial yield stress.
<a id="member-rotationtolerance"></a>
- `readonly rotationTolerance?: number` — Spatial rotation geodesic and angular speed floors in rad and rad/s.
<a id="member-angularvelocitytolerance"></a>
- `readonly angularVelocityTolerance?: number` — *Unverified: no doc comment*
<a id="member-separationtolerance"></a>
- `readonly separationTolerance?: number` — Cohesive peak opening in m and dimensionless damage.
<a id="member-damagetolerance"></a>
- `readonly damageTolerance?: number` — *Unverified: no doc comment*
<a id="member-contactenergytolerance"></a>
- `readonly contactEnergyTolerance?: number` — Absolute floor in J for shell contact stored energy and losses.
<a id="member-newton"></a>
- `readonly newton?: Omit<SparseSolidSolverOptions, "steps"> & Omit<SparseSpatialSolverOptions, "steps">` — Force equilibrium within each implicit stage.

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`stepAdaptive`](stepAdaptive.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/adaptive.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/adaptive.ts#L80)

<!-- END GENERATED -->
