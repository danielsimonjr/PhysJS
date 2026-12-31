[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / getHydraulicMotion

# getHydraulicMotion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:430`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/hydraulics.ts#L430)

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
- Source [`functions/src/hydraulics.ts#L430`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/hydraulics.ts#L430)

<!-- END GENERATED -->
