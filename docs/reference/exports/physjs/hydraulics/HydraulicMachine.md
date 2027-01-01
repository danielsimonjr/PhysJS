[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicMachine

# HydraulicMachine

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-machine.ts:31`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/hydraulic-machine.ts#L31)

**Usage**

```ts
interface HydraulicMachine
```

Mechanical port for stepHydraulicWorld.

## Import

```ts
import type { HydraulicMachine } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicMachine
```

## Public Members

<a id="member-shaft"></a>
- `readonly shaft: JointHandle` — Continuous hinge or revolute, with body A the housing and B the rotor.
<a id="member-options"></a>
- `readonly options: HydraulicMachineOptions` — *Unverified: no doc comment*
<a id="member-port"></a>
- `readonly port?: "inlet" | "rail"` — Metered hose inlet or cylinder rail (default). Coincident without a hose.

## See Also

[`HydraulicMachineMotion`](HydraulicMachineMotion.md) · [`HydraulicMachineOptions`](HydraulicMachineOptions.md) · [`HydraulicMachineReport`](HydraulicMachineReport.md) · [`hydraulicMachineResponse`](hydraulicMachineResponse.md) · [`ScenarioHydraulicMachine`](ScenarioHydraulicMachine.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-machine.ts#L31`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/hydraulic-machine.ts#L31)

<!-- END GENERATED -->
