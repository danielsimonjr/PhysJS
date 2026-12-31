[PhysJS Reference](../../index.md) / [Continuum](index.md) / DruckerPragerOptions

# DruckerPragerOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/drucker-prager.ts:5`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/drucker-prager.ts#L5)

**Usage**

```ts
interface DruckerPragerOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { DruckerPragerOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface DruckerPragerOptions
```

## Public Members

<a id="member-frictionangle"></a>
- `readonly frictionAngle: number` — Slope angle in radians. The cone in mean tensile stress and q has slope −tan(angle).
<a id="member-dilationangle"></a>
- `readonly dilationAngle?: number` — Plastic potential angle in radians, from zero to frictionAngle. Defaults to associated flow.
<a id="member-calibration"></a>
- `readonly calibration?: "shear" | "tension" | "compression"` — Stress measure used for yieldStress and hardening. Default shear (q at zero pressure).

## See Also

[`DruckerPragerResponse`](DruckerPragerResponse.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/drucker-prager.ts#L5`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/drucker-prager.ts#L5)

<!-- END GENERATED -->
