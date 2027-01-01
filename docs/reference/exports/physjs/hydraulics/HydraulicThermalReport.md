[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicThermalReport

# HydraulicThermalReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-fluid.ts:65`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-fluid.ts#L65)

**Usage**

```ts
interface HydraulicThermalReport
```

End-of-step fluid thermal telemetry.

## Import

```ts
import type { HydraulicThermalReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicThermalReport
```

## Public Members

<a id="member-temperature"></a>
- `readonly temperature: number` — End-of-step bulk oil temperature.
<a id="member-temperaturerate"></a>
- `readonly temperatureRate: number` — Instantaneous rate of temperature change, K/s.
<a id="member-heatpower"></a>
- `readonly heatPower: number` — Total dissipative heating power entering the fluid this step, W.
<a id="member-coolingpower"></a>
- `readonly coolingPower: number` — Cooling power rejected to ambient at end-of-step temperature, W.
<a id="member-effectiveviscosity"></a>
- `readonly effectiveViscosity?: number` — Effective oil viscosity used this step (when hose viscosity is active), Pa s.

## See Also

[`darcyFrictionFactor`](darcyFrictionFactor.md) · [`effectiveBulkModulus`](effectiveBulkModulus.md) · [`effectiveViscosity`](effectiveViscosity.md) · [`HydraulicCavitationOptions`](HydraulicCavitationOptions.md) · [`HydraulicThermalOptions`](HydraulicThermalOptions.md) · [`HydraulicThermalState`](HydraulicThermalState.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-fluid.ts#L65`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-fluid.ts#L65)

<!-- END GENERATED -->
