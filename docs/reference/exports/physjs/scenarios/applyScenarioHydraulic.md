[PhysJS Reference](../../index.md) / [Scenarios](index.md) / applyScenarioHydraulic

# applyScenarioHydraulic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:180`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/scenario.ts#L180)

**Usage**

```ts
applyScenarioHydraulic(scene, id, command, dt)
```

Queue one named actuator load and retain its pressure and spool state.

## Import

```ts
import { applyScenarioHydraulic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyScenarioHydraulic(scene: LoadedScenario, id: string, command: number, dt: number): { stroke: number; speed: number; forceOnB: number[]; next: { spool: number; pressures: number[]; }; force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; }
```

## See Also

[`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md) · [`LoadedHydraulic`](LoadedHydraulic.md) · [`LoadedScenario`](LoadedScenario.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L180`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/scenario.ts#L180)

<!-- END GENERATED -->
