[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2Twist

# ros2Twist

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:254`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/ros2/messages.ts#L254)

**Usage**

```ts
ros2Twist(time, linear, angular)
```

Convert motion data to a ROS 2 twist message.

## Import

```ts
import { ros2Twist } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ros2Twist(time: number, linear: ArrayLike<number>, angular: ArrayLike<number>): Ros2Message
```

## See Also

[`readRos2Twist`](readRos2Twist.md) · [`ros2Clock`](ros2Clock.md) · [`ros2DepthImage`](ros2DepthImage.md) · [`ros2Imu`](ros2Imu.md) · [`Ros2JointSample`](Ros2JointSample.md) · [`ros2JointState`](ros2JointState.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L254`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/ros2/messages.ts#L254)

<!-- END GENERATED -->
