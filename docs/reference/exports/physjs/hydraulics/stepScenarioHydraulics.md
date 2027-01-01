[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / stepScenarioHydraulics

# stepScenarioHydraulics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulic-step.ts:304`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/hydraulic-step.ts#L304)

**Usage**

```ts
stepScenarioHydraulics(scene, commands, dt, options)
```

Advance a loaded world's named cylinders together. Supply one signed command per cylinder, including zero for valves commanded closed. For scenes with a shared supply pass its command in options.railCommand. The optional machines map reports by machine ID.

## Import

```ts
import { stepScenarioHydraulics } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepScenarioHydraulics(scene: LoadedScenario, commands: Readonly<Record<string, number>>, dt: number, options?: ScenarioHydraulicSolveOptions): { machines: Map<unknown, unknown>; results: Map<string, { stroke: number; speed: number; terminalSpeed: number; forceOnB: number[]; linkInflows: number[]; next: { spool: number; pressures: number[]; }; force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; }>; rail: any; links: HydraulicLinkReport[]; torqueResidual: number; iterations: number; evaluations: number; residual: number; }
```

## See Also

[`HydraulicDrive`](HydraulicDrive.md) · [`HydraulicSolveOptions`](HydraulicSolveOptions.md) · [`ScenarioHydraulicSolveOptions`](ScenarioHydraulicSolveOptions.md) · [`stepHydraulicWorld`](stepHydraulicWorld.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-step.ts#L304`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/hydraulic-step.ts#L304)

<!-- END GENERATED -->
