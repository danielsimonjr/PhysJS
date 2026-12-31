[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2BodyState

# ros2BodyState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/chrono.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/ros2/chrono.ts#L20)

**Usage**

```ts
ros2BodyState(world, body, name, acceleration)
```

Chrono 10 ChROSBodyHandler conventions. Pose and linear quantities use world axes. Angular quantities use body axes. Acceleration includes gravity for a body in free fall.

## Import

```ts
import { ros2BodyState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ros2BodyState(world: World, body: BodyHandle, name: string, acceleration: Ros2BodyAcceleration): { pose: Ros2Message; twist: Ros2Message; accel: Ros2Message; body: Ros2Message; }
```

## See Also

[`readRos2DriverInputs`](readRos2DriverInputs.md) · [`ros2ActuatorState`](ros2ActuatorState.md) · [`Ros2BodyAcceleration`](Ros2BodyAcceleration.md) · [`ros2CraneState`](ros2CraneState.md) · [`ros2DriverInputs`](ros2DriverInputs.md) · [`Ros2DriverInputs`](Ros2DriverInputs-interface-2.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/chrono.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/ros2/chrono.ts#L20)

<!-- END GENERATED -->
