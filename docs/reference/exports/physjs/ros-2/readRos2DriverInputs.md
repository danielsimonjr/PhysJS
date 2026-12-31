[PhysJS Reference](../../index.md) / [ROS 2](index.md) / readRos2DriverInputs

# readRos2DriverInputs

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/chrono.ts:108`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/chrono.ts#L108)

**Usage**

```ts
readRos2DriverInputs(data)
```

Read a Chrono vehicle command with its signed ROS stamp, in nanoseconds.

## Import

```ts
import { readRos2DriverInputs } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function readRos2DriverInputs(data: Uint8Array): { steering: number; throttle: number; braking: number; clutch: number; frameId: string; stamp: bigint; }
```

## See Also

[`ros2ActuatorState`](ros2ActuatorState.md) · [`Ros2BodyAcceleration`](Ros2BodyAcceleration.md) · [`ros2BodyState`](ros2BodyState.md) · [`ros2CraneState`](ros2CraneState.md) · [`ros2DriverInputs`](ros2DriverInputs.md) · [`Ros2DriverInputs`](Ros2DriverInputs-interface-2.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/chrono.ts#L108`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/chrono.ts#L108)

<!-- END GENERATED -->
