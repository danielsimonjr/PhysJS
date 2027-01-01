[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / stepHydraulicWorld

# stepHydraulicWorld

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulic-step.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-step.ts#L62)

**Usage**

```ts
stepHydraulicWorld(world, drives, dt, options)
```

Advance cylinders, rotary machines and the rigid world together once. Neither a trial nor a failed solve consumes a pending load, event, target or fluid state. Retain results[i].next and, if present, rail.next for the next step. Input states are immutable. The optional machines array lists torque and terminal speed in input order. torqueResidual is measured in N m.

## Import

```ts
import { stepHydraulicWorld } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepHydraulicWorld(world: World, drives: readonly HydraulicDrive[], dt: number, options?: HydraulicSolveOptions): { rail: HydraulicRailReport; results: { stroke: number; speed: number; terminalSpeed: number; forceOnB: number[]; linkInflows: number[]; next: { spool: number; pressures: number[]; }; cavitating: boolean[]; force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; }[]; links: HydraulicLinkReport[]; machines: { appliedTorque: number; torqueOnB: number[]; terminalSpeed: number; speed: number; displacement: number; pressureDrop: number; flow: number; leakageFlow: number; torque: number; shaftPower: number; hydraulicPower: number; leakagePower: number; dragPower: number; }[]; torqueResidual: number; iterations: number; evaluations: number; residual: number; }
```

## See Also

[`HydraulicDrive`](HydraulicDrive.md) · [`HydraulicSolveOptions`](HydraulicSolveOptions.md) · [`ScenarioHydraulicSolveOptions`](ScenarioHydraulicSolveOptions.md) · [`stepScenarioHydraulics`](stepScenarioHydraulics.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-step.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-step.ts#L62)

<!-- END GENERATED -->
