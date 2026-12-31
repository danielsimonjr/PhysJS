[PhysJS Reference](../../index.md) / [Continuum](index.md) / DruckerPragerResponse

# DruckerPragerResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/drucker-prager.ts:14`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/drucker-prager.ts#L14)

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
- `readonly plasticVolumetricStrain: number` — Current plastic dilation, tr(εp) or log(det Fp).
<a id="member-yieldfunction"></a>
- `readonly yieldFunction: number` — q + tan(frictionAngle) meanStress − calibrated intercept, in Pa.
<a id="member-branch"></a>
- `readonly branch: "cone" | "elastic" | "apex"` — The current trial, with elastic unloading tangent on a previously accepted boundary.

## See Also

[`DruckerPragerOptions`](DruckerPragerOptions.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/drucker-prager.ts#L14`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/drucker-prager.ts#L14)

<!-- END GENERATED -->
