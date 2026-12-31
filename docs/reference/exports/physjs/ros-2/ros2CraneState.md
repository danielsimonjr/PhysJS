[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2CraneState

# ros2CraneState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/chrono.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/chrono.ts#L80)

**Usage**

```ts
ros2CraneState(time, motion)
```

ChROSCraneStateHandler extension in metres and rate in m/s.

## Import

```ts
import { ros2CraneState } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function ros2CraneState(time: number, motion: Pick<HydraulicMotion, "stroke" | "speed">): Ros2Message
```

## See Also

[`readRos2DriverInputs`](readRos2DriverInputs.md) · [`ros2ActuatorState`](ros2ActuatorState.md) · [`Ros2BodyAcceleration`](Ros2BodyAcceleration.md) · [`ros2BodyState`](ros2BodyState.md) · [`ros2DriverInputs`](ros2DriverInputs.md) · [`Ros2DriverInputs`](Ros2DriverInputs-interface-2.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/chrono.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/chrono.ts#L80)

<!-- END GENERATED -->
