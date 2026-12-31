[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2ActuatorState

# ros2ActuatorState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/chrono.ts:64`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/chrono.ts#L64)

**Usage**

```ts
ros2ActuatorState(time, state, force, command)
```

ChROSActuatorStateHandler fields, in N, normalized spool, Pa, Pa and normalized command.

## Import

```ts
import { ros2ActuatorState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ros2ActuatorState(time: number, state: HydraulicState, force: number, command: number): Ros2Message
```

## See Also

[`readRos2DriverInputs`](readRos2DriverInputs.md) · [`Ros2BodyAcceleration`](Ros2BodyAcceleration.md) · [`ros2BodyState`](ros2BodyState.md) · [`ros2CraneState`](ros2CraneState.md) · [`ros2DriverInputs`](ros2DriverInputs.md) · [`Ros2DriverInputs`](Ros2DriverInputs-interface-2.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/chrono.ts#L64`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/chrono.ts#L64)

<!-- END GENERATED -->
