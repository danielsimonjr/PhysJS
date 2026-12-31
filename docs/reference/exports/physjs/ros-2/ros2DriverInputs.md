[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2DriverInputs

# ros2DriverInputs

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/chrono.ts:99`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/ros2/chrono.ts#L99)

**Usage**

```ts
ros2DriverInputs(time, input, frameId)
```

chrono_ros_interfaces/DriverInputs also permits an empty header frame ID.

## Import

```ts
import { ros2DriverInputs } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ros2DriverInputs(time: number, input: Ros2DriverInputs, frameId?: string): Ros2Message
```

## See Also

[`readRos2DriverInputs`](readRos2DriverInputs.md) · [`ros2ActuatorState`](ros2ActuatorState.md) · [`Ros2BodyAcceleration`](Ros2BodyAcceleration.md) · [`ros2BodyState`](ros2BodyState.md) · [`ros2CraneState`](ros2CraneState.md) · [`Ros2DriverInputs`](Ros2DriverInputs-interface-2.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/chrono.ts#L99`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/ros2/chrono.ts#L99)

<!-- END GENERATED -->
