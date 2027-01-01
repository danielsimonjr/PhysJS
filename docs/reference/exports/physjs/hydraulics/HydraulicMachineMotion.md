[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicMachineMotion

# HydraulicMachineMotion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-machine.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/hydraulic-machine.ts#L22)

**Usage**

```ts
interface HydraulicMachineMotion
```

Prescribed shaft motion for stepHydraulicNetwork.

## Import

```ts
import type { HydraulicMachineMotion } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicMachineMotion
```

## Public Members

<a id="member-options"></a>
- `readonly options: HydraulicMachineOptions` — *Unverified: no doc comment*
<a id="member-port"></a>
- `readonly port?: "inlet" | "rail"` — Metered hose inlet or cylinder rail (default). Coincident without a hose.
<a id="member-speed"></a>
- `readonly speed: number` — Speed of the rotor relative to its housing in rad/s.

## See Also

[`HydraulicMachine`](HydraulicMachine.md) · [`HydraulicMachineOptions`](HydraulicMachineOptions.md) · [`HydraulicMachineReport`](HydraulicMachineReport.md) · [`hydraulicMachineResponse`](hydraulicMachineResponse.md) · [`ScenarioHydraulicMachine`](ScenarioHydraulicMachine.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-machine.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/hydraulic-machine.ts#L22)

<!-- END GENERATED -->
