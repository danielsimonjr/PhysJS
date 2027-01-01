[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicThermalOptions

# HydraulicThermalOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-fluid.ts:29`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-fluid.ts#L29)

**Usage**

```ts
interface HydraulicThermalOptions
```

Lumped fluid thermal balance and optional viscosity-temperature feedback.

## Import

```ts
import type { HydraulicThermalOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicThermalOptions
```

## Public Members

<a id="member-heatcapacity"></a>
- `readonly heatCapacity: number` — Total thermal heat capacity of the circuit oil (mass * specificHeat), J/K.
<a id="member-ambienttemperature"></a>
- `readonly ambientTemperature: number` — Ambient / cooler sink temperature (K or C, consistent with thermal state).
<a id="member-coolingconductance"></a>
- `readonly coolingConductance?: number` — Convective / oil-cooler heat transfer coefficient to ambient, W/K. Default 0.
<a id="member-referencetemperature"></a>
- `readonly referenceTemperature?: number` — Reference temperature for nominal hose viscosity. Defaults to ambientTemperature.
<a id="member-viscositysensitivity"></a>
- `readonly viscositySensitivity?: number` — Exponential viscosity-temperature sensitivity beta in mu(T) = mu0 * exp(-beta*(T-Tref)), 1/K. Default 0.
<a id="member-minviscosity"></a>
- `readonly minViscosity?: number` — Lower bound on dynamic viscosity in Pa s when viscositySensitivity > 0. Default 1e-4.

## See Also

[`darcyFrictionFactor`](darcyFrictionFactor.md) · [`effectiveBulkModulus`](effectiveBulkModulus.md) · [`effectiveViscosity`](effectiveViscosity.md) · [`HydraulicCavitationOptions`](HydraulicCavitationOptions.md) · [`HydraulicThermalReport`](HydraulicThermalReport.md) · [`HydraulicThermalState`](HydraulicThermalState.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-fluid.ts#L29`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-fluid.ts#L29)

<!-- END GENERATED -->
