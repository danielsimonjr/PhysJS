[PhysJS Reference](../../index.md) / [Joints](index.md) / ClutchThermalState

# ClutchThermalState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/clutch-thermal.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/clutch-thermal.ts#L24)

**Usage**

```ts
interface ClutchThermalState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ClutchThermalState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ClutchThermalState
```

## Public Members

<a id="member-temperature"></a>
- `readonly temperature: number` — Current plate temperature in °C.
<a id="member-wear"></a>
- `readonly wear: number` — Worn fraction, from zero to one.
<a id="member-capacityfactor"></a>
- `readonly capacityFactor: number` — Combined fade and wear multiplier, before modulation.
<a id="member-availablelimits"></a>
- `readonly availableLimits: [number, number]` — Current bounds including modulation and thermal losses in N m.
<a id="member-generatedheat"></a>
- `readonly generatedHeat: number` — Cumulative mechanical work dissipated by slip in J.
<a id="member-rejectedheat"></a>
- `readonly rejectedHeat: number` — Net heat lost to the reservoir in J, negative for heat gained.
<a id="member-storedenergy"></a>
- `readonly storedEnergy: number` — Sensible energy relative to the reservoir in J.

## See Also

[`ClutchThermalOptions`](ClutchThermalOptions.md) · [`addClutch`](addClutch.md) · [`addJoint`](addJoint.md) · [`addPlanetary`](addPlanetary.md) · [`addShaftEngine`](addShaftEngine.md) · [`addShaftGearbox`](addShaftGearbox.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/clutch-thermal.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/clutch-thermal.ts#L24)

<!-- END GENERATED -->
