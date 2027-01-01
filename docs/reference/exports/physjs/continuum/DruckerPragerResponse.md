[PhysJS Reference](../../index.md) / [Continuum](index.md) / DruckerPragerResponse

# DruckerPragerResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/drucker-prager.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/drucker-prager.ts#L25)

**Usage**

```ts
interface DruckerPragerResponse
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { DruckerPragerResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface DruckerPragerResponse
```

## Public Members

<a id="member-meanstress"></a>
- `readonly meanStress: number` — Mean stress in Pa, positive in tension. Finite strains use Kirchhoff stress.
<a id="member-plasticvolumetricstrain"></a>
- `readonly plasticVolumetricStrain: number` — Current plastic dilation, tr(εp) or log(det Fp). Negative under net compaction.
<a id="member-yieldfunction"></a>
- `readonly yieldFunction: number` — q + tan(frictionAngle) meanStress − calibrated intercept, in Pa.
<a id="member-branch"></a>
- `readonly branch: "apex" | "cap" | "capCorner" | "cone" | "elastic" | "tension" | "tensionCorner"` — Active return branch for the current trial.
<a id="member-capyieldfunction"></a>
- `readonly capYieldFunction?: number` — Cap yield function value at the returned stress in Pa (present when capPressure is set).
<a id="member-cappressure"></a>
- `readonly capPressure?: number` — Current hardened hydrostatic cap pressure p_c in Pa (present when capPressure is set).

## See Also

[`DruckerPragerOptions`](DruckerPragerOptions.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/drucker-prager.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/drucker-prager.ts#L25)

<!-- END GENERATED -->
