[PhysJS Reference](../../index.md) / [Continuum](index.md) / DruckerPragerOptions

# DruckerPragerOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/drucker-prager.ts:6`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/drucker-prager.ts#L6)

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
<a id="member-cappressure"></a>
- `readonly capPressure?: number` — Initial hydrostatic compressive cap yield pressure in Pa (> 0). Bounds meanStress >= −p_c.
<a id="member-caphardening"></a>
- `readonly capHardening?: number` — Linear compressive cap hardening modulus in Pa (>= 0): p_c = capPressure + capHardening * eps_cap.
<a id="member-capeccentricity"></a>
- `readonly capEccentricity?: number` — Elliptical cap eccentricity R >= 0 (horizontal-to-vertical semi-axis ratio in (p, q)). Omit or set 0 for a flat volumetric cap at meanStress = −p_c.
<a id="member-tensioncutoff"></a>
- `readonly tensionCutoff?: number` — Hydrostatic tension cutoff in Pa (>= 0). Bounds meanStress <= tensionCutoff and resolves tensile trials beyond a zero-dilation perfect-plastic apex.

## See Also

[`DruckerPragerResponse`](DruckerPragerResponse.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/drucker-prager.ts#L6`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/drucker-prager.ts#L6)

<!-- END GENERATED -->
