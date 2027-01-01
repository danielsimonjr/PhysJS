[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicRailReport

# HydraulicRailReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-rail.ts:91`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-rail.ts#L91)

**Usage**

```ts
interface HydraulicRailReport
```

Effective flow and power at final pressure. When the inlet integrates valve exposure, these values account for the open fraction of the step.

## Import

```ts
import type { HydraulicRailReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicRailReport
```

## Public Members

<a id="member-next"></a>
- `next: HydraulicRailState` — *Unverified: no doc comment*
<a id="member-hose"></a>
- `hose?: HydraulicHoseReport` — Distributed line response including compression of the end volumes.
<a id="member-machines"></a>
- `machines?: HydraulicMachineReport[]` — Results in machine input order when rotary machines are attached.
<a id="member-machineflow"></a>
- `machineFlow?: number` — Net machine flow at both ends in m³/s, separate from metered flow.
<a id="member-flow"></a>
- `flow: number` — Net metered inlet flow, pumpFlow minus drainFlow in m³/s.
<a id="member-pumpflow"></a>
- `pumpFlow: number` — Signed metered volume rates from pump and toward tank in m³/s.
<a id="member-drainflow"></a>
- `drainFlow: number` — *Unverified: no doc comment*
<a id="member-demandflows"></a>
- `demandFlows: number[]` — Signed delivery to each directional valve in drive order, m³/s.
<a id="member-demand"></a>
- `demand: number` — Total demand from cylinders, m³/s. Negative during regeneration.
<a id="member-reliefflow"></a>
- `reliefFlow: number` — Loss to the return reservoir through the rail relief, m³/s.
<a id="member-pumppower"></a>
- `pumpPower: number` — Hydraulic input power from the pump, relative to tank, W.
<a id="member-deliverypower"></a>
- `deliveryPower: number` — Signed hydraulic power into the cylinder valves, relative to tank, W.
<a id="member-valvepower"></a>
- `valvePower: number` — Losses in the inlet spool and rail relief, W.
<a id="member-reliefpower"></a>
- `reliefPower: number` — *Unverified: no doc comment*
<a id="member-spoolrate"></a>
- `spoolRate: number` — End spool derivative and effective pressure rate in 1/s and Pa/s.
<a id="member-pressurerate"></a>
- `pressureRate: number` — *Unverified: no doc comment*
<a id="member-cavitating"></a>
- `cavitating?: boolean` — Present when rail cavitation is configured: whether final rail pressure is below vaporPressure.
<a id="member-thermal"></a>
- `thermal?: HydraulicThermalReport` — Present when rail thermal options are configured: fluid temperature and heat balance.

## See Also

[`HydraulicRail`](HydraulicRail.md) · [`HydraulicRailDrive`](HydraulicRailDrive.md) · [`HydraulicRailOptions`](HydraulicRailOptions.md) · [`HydraulicRailState`](HydraulicRailState.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-rail.ts#L91`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-rail.ts#L91)

<!-- END GENERATED -->
