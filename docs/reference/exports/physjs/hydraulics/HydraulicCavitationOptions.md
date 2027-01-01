[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicCavitationOptions

# HydraulicCavitationOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-fluid.ts:6`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-fluid.ts#L6)

**Usage**

```ts
interface HydraulicCavitationOptions
```

Cavitation and entrained-air bulk-modulus model (Cho-Merritt mixture law). All pressures of a circuit that uses this model are absolute.

## Import

```ts
import type { HydraulicCavitationOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicCavitationOptions
```

## Public Members

<a id="member-vaporpressure"></a>
- `readonly vaporPressure?: number` — Absolute vapor pressure in Pa, not negative and strictly below tank pressure. Default 0.
<a id="member-atmosphericpressure"></a>
- `readonly atmosphericPressure?: number` — Atmospheric reference pressure in Pa for entrained free air. Default 101325.
<a id="member-airfraction"></a>
- `readonly airFraction?: number` — Entrained free-air volume fraction at atmospheric pressure in [0, 0.25]. Default 0.005.
<a id="member-polytropic"></a>
- `readonly polytropic?: number` — Polytropic gas exponent (>= 1, e.g. 1.4 adiabatic). Default 1.4.
<a id="member-minbulk"></a>
- `readonly minBulk?: number` — Minimum effective bulk modulus in Pa during vapor cavitation. Default 1e6.

## See Also

[`darcyFrictionFactor`](darcyFrictionFactor.md) · [`effectiveBulkModulus`](effectiveBulkModulus.md) · [`effectiveViscosity`](effectiveViscosity.md) · [`HydraulicThermalOptions`](HydraulicThermalOptions.md) · [`HydraulicThermalReport`](HydraulicThermalReport.md) · [`HydraulicThermalState`](HydraulicThermalState.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-fluid.ts#L6`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-fluid.ts#L6)

<!-- END GENERATED -->
