[PhysJS Reference](../../index.md) / [Joints](index.md) / ClutchThermalOptions

# ClutchThermalOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/clutch-thermal.ts:7`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/joints/clutch-thermal.ts#L7)

**Usage**

```ts
interface ClutchThermalOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ClutchThermalOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ClutchThermalOptions
```

## Public Members

<a id="member-heatcapacity"></a>
- `readonly heatCapacity: number` — Effective heat capacity of the whole pack in J/K.
<a id="member-ambienttemperature"></a>
- `readonly ambientTemperature?: number` — Reservoir temperature in °C, default 20.
<a id="member-initialtemperature"></a>
- `readonly initialTemperature?: number` — Initial temperature in °C, default ambient.
<a id="member-cooling"></a>
- `readonly cooling?: number` — Heat loss coefficient in W/K, default zero.
<a id="member-fade"></a>
- `readonly fade?: { readonly start: number; readonly end: number; readonly minimumFactor: number; }` — Linear reversible capacity loss from start to end in °C.
<a id="member-wearenergy"></a>
- `readonly wearEnergy?: number` — Generated joules per unit of wear. Omit for no additional wear.
<a id="member-initialwear"></a>
- `readonly initialWear?: number` — Initial worn fraction in [0,1].

## See Also

[`ClutchThermalState`](ClutchThermalState.md) · [`addClutch`](addClutch.md) · [`addJoint`](addJoint.md) · [`addPlanetary`](addPlanetary.md) · [`addShaftEngine`](addShaftEngine.md) · [`addShaftGearbox`](addShaftGearbox.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/clutch-thermal.ts#L7`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/joints/clutch-thermal.ts#L7)

<!-- END GENERATED -->
