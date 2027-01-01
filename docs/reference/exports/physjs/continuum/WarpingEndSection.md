[PhysJS Reference](../../index.md) / [Continuum](index.md) / WarpingEndSection

# WarpingEndSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-taper.ts:4`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/warping-taper.ts#L4)

**Usage**

```ts
interface WarpingEndSection
```

Physical properties at end B of a tapered sectorial mode.

## Import

```ts
import type { WarpingEndSection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WarpingEndSection
```

## Public Members

<a id="member-warpingconstant"></a>
- `readonly warpingConstant: number` — Physical sectorial second moment at B, m⁶.
<a id="member-warpingmass"></a>
- `readonly warpingMass?: number` — Physical sectorial mass moment at B, kg m³. Defaults to retaining the A ratio of warping mass to sectorial second moment.
<a id="member-young"></a>
- `readonly young?: number` — Young's modulus in Pa of the sectorial mode alone. Defaults to the A value.
<a id="member-modescale"></a>
- `readonly modeScale?: number` — Ratio of sectorial coordinates ωB / ωA on corresponding fibers. Positive and constant across the section. Defaults to one.

## See Also

[`SectorialTaper`](SectorialTaper.md) · [`WarpingStation`](WarpingStation.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-taper.ts#L4`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/warping-taper.ts#L4)

<!-- END GENERATED -->
