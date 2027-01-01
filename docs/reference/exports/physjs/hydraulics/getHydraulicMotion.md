[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / getHydraulicMotion

# getHydraulicMotion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:541`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulics.ts#L541)

**Usage**

```ts
getHydraulicMotion(world, attachment)
```

Current actuator travel and speed using the velocities at both pins.

## Import

```ts
import { getHydraulicMotion } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getHydraulicMotion(world: World, attachment: HydraulicAttachment): { pointA: number[]; pointB: number[]; axis: number[]; stroke: number; speed: number; }
```

## See Also

[`applyHydraulicActuator`](applyHydraulicActuator.md) · [`HydraulicAttachment`](HydraulicAttachment.md) · [`HydraulicCircuit`](HydraulicCircuit.md) · [`HydraulicMotion`](HydraulicMotion.md) · [`HydraulicOptions`](HydraulicOptions.md) · [`HydraulicReliefValve`](HydraulicReliefValve.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L541`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulics.ts#L541)

<!-- END GENERATED -->
