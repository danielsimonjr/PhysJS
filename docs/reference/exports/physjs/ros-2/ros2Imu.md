[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2Imu

# ros2Imu

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:63`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/messages.ts#L63)

**Usage**

```ts
ros2Imu(frameId, sample)
```

Unavailable orientation is signalled by orientation_covariance[0] = -1.

## Import

```ts
import { ros2Imu } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function ros2Imu(frameId: string, sample: ImuSample): Ros2Message
```

## See Also

[`readRos2Twist`](readRos2Twist.md) · [`ros2Clock`](ros2Clock.md) · [`ros2DepthImage`](ros2DepthImage.md) · [`Ros2JointSample`](Ros2JointSample.md) · [`ros2JointState`](ros2JointState.md) · [`ros2Lidar`](ros2Lidar.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L63`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/messages.ts#L63)

<!-- END GENERATED -->
