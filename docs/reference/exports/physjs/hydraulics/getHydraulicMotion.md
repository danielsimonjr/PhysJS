[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / getHydraulicMotion

# getHydraulicMotion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:430`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/hydraulics.ts#L430)

**Usage**

```ts
getHydraulicMotion(world, attachment)
```

Current actuator travel and speed using the velocities at both pins.

## Import

```ts
import { getHydraulicMotion } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getHydraulicMotion(world: World, attachment: HydraulicAttachment): { pointA: number[]; pointB: number[]; axis: number[]; stroke: number; speed: number; }
```

## See Also

[`applyHydraulicActuator`](applyHydraulicActuator.md) · [`HydraulicAttachment`](HydraulicAttachment.md) · [`HydraulicCircuit`](HydraulicCircuit.md) · [`HydraulicMotion`](HydraulicMotion.md) · [`HydraulicOptions`](HydraulicOptions.md) · [`HydraulicReliefValve`](HydraulicReliefValve.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L430`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/hydraulics.ts#L430)

<!-- END GENERATED -->
