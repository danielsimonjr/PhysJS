[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / ScenarioHydraulicMachine

# ScenarioHydraulicMachine

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-machine.ts:40`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/hydraulic-machine.ts#L40)

**Usage**

```ts
interface ScenarioHydraulicMachine
```

A machine bound to a named rotary joint in a scenario.

## Import

```ts
import type { ScenarioHydraulicMachine } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScenarioHydraulicMachine
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-shaft"></a>
- `readonly shaft: string` — *Unverified: no doc comment*
<a id="member-options"></a>
- `readonly options: HydraulicMachineOptions` — *Unverified: no doc comment*
<a id="member-port"></a>
- `readonly port?: "inlet" | "rail"` — Metered hose inlet or cylinder rail (default). Coincident without a hose.

## See Also

[`HydraulicMachine`](HydraulicMachine.md) · [`HydraulicMachineMotion`](HydraulicMachineMotion.md) · [`HydraulicMachineOptions`](HydraulicMachineOptions.md) · [`HydraulicMachineReport`](HydraulicMachineReport.md) · [`hydraulicMachineResponse`](hydraulicMachineResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-machine.ts#L40`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/hydraulic-machine.ts#L40)

<!-- END GENERATED -->
