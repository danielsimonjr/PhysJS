[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / applyHydraulicActuator

# applyHydraulicActuator

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:458`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/hydraulics.ts#L458)

**Usage**

```ts
applyHydraulicActuator(world, attachment, options, state, command, dt)
```

Sample two local anchors and queue the equal and opposite start-of-step cylinder loads. Call once per mechanical timestep, then retain result.next.

## Import

```ts
import { applyHydraulicActuator } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function applyHydraulicActuator(world: World, attachment: HydraulicAttachment, options: HydraulicOptions, state: HydraulicState, command: number, dt: number): { stroke: number; speed: number; forceOnB: number[]; next: { spool: number; pressures: number[]; }; force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; }
```

## See Also

[`getHydraulicMotion`](getHydraulicMotion.md) · [`HydraulicAttachment`](HydraulicAttachment.md) · [`HydraulicCircuit`](HydraulicCircuit.md) · [`HydraulicMotion`](HydraulicMotion.md) · [`HydraulicOptions`](HydraulicOptions.md) · [`HydraulicReliefValve`](HydraulicReliefValve.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L458`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/hydraulics.ts#L458)

<!-- END GENERATED -->
