[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicMachineOptions

# HydraulicMachineOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-machine.ts:9`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-machine.ts#L9)

**Usage**

```ts
interface HydraulicMachineOptions
```

Reversible pump/motor. The rotating bodies supply all inertia.

## Import

```ts
import type { HydraulicMachineOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicMachineOptions
```

## Public Members

<a id="member-displacement"></a>
- `readonly displacement: number` — Maximum volume displacement per radian, m³/rad, strictly positive.
<a id="member-setting"></a>
- `readonly setting?: number` — Signed fraction of full displacement in [-1,1]. Default +1. Positive speed and positive displacement pump oil into the rail.
<a id="member-leakage"></a>
- `readonly leakage?: number` — Internal flow from rail to tank per Pa, m³/(s Pa). Default 0.
<a id="member-damping"></a>
- `readonly damping?: number` — Viscous resistance to relative shaft motion, N m s/rad. Default 0.

## See Also

[`HydraulicMachine`](HydraulicMachine.md) · [`HydraulicMachineMotion`](HydraulicMachineMotion.md) · [`HydraulicMachineReport`](HydraulicMachineReport.md) · [`hydraulicMachineResponse`](hydraulicMachineResponse.md) · [`ScenarioHydraulicMachine`](ScenarioHydraulicMachine.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-machine.ts#L9`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-machine.ts#L9)

<!-- END GENERATED -->
