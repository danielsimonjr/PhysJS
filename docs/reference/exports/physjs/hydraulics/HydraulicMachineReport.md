[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicMachineReport

# HydraulicMachineReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-machine.ts:48`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulic-machine.ts#L48)

**Usage**

```ts
interface HydraulicMachineReport
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { HydraulicMachineReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicMachineReport
```

## Public Members

<a id="member-speed"></a>
- `speed: number` — Relative angular speed, rad/s, and signed displacement, m³/rad.
<a id="member-displacement"></a>
- `displacement: number` — *Unverified: no doc comment*
<a id="member-pressuredrop"></a>
- `pressureDrop: number` — Local port pressure minus tank pressure, Pa.
<a id="member-flow"></a>
- `flow: number` — Net flow into rail, and internal leakage toward tank, m³/s.
<a id="member-leakageflow"></a>
- `leakageFlow: number` — *Unverified: no doc comment*
<a id="member-torque"></a>
- `torque: number` — Torque applied to the rotor along the hinge axis, N m.
<a id="member-shaftpower"></a>
- `shaftPower: number` — Mechanical input from shaft and net output to fluid, W.
<a id="member-hydraulicpower"></a>
- `hydraulicPower: number` — *Unverified: no doc comment*
<a id="member-leakagepower"></a>
- `leakagePower: number` — Leakage and viscous dissipation, W.
<a id="member-dragpower"></a>
- `dragPower: number` — *Unverified: no doc comment*

## See Also

[`HydraulicMachine`](HydraulicMachine.md) · [`HydraulicMachineMotion`](HydraulicMachineMotion.md) · [`HydraulicMachineOptions`](HydraulicMachineOptions.md) · [`hydraulicMachineResponse`](hydraulicMachineResponse.md) · [`ScenarioHydraulicMachine`](ScenarioHydraulicMachine.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-machine.ts#L48`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulic-machine.ts#L48)

<!-- END GENERATED -->
