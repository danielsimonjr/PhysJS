[PhysJS Reference](../../index.md) / [Continuum](index.md) / WarpingStation

# WarpingStation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/warping-taper.ts:26`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/warping-taper.ts#L26)

**Usage**

```ts
interface WarpingStation
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { WarpingStation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WarpingStation
```

## Public Members

<a id="member-young"></a>
- `readonly young: number` — Physical sectorial quantities in SI at this station.
<a id="member-warpingconstant"></a>
- `readonly warpingConstant: number` — *Unverified: no doc comment*
<a id="member-warpingmass"></a>
- `readonly warpingMass: number` — *Unverified: no doc comment*
<a id="member-modescale"></a>
- `readonly modeScale: number` — *Unverified: no doc comment*
<a id="member-modegradient"></a>
- `readonly modeGradient: number` — Derivative of the physical amplitude times the twist rate (1/m²).
<a id="member-modetorque"></a>
- `readonly modeTorque: number` — Torque conjugate to θ′ arising from the variation of mode amplitude.

## See Also

[`SectorialTaper`](SectorialTaper.md) · [`WarpingEndSection`](WarpingEndSection.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/warping-taper.ts#L26`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/warping-taper.ts#L26)

<!-- END GENERATED -->
