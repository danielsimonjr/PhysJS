[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2MagneticField

# ros2MagneticField

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:77`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/messages.ts#L77)

**Usage**

```ts
ros2MagneticField(frameId, sample)
```

Convert a magnetic field reading to a ROS 2 message.

## Import

```ts
import { ros2MagneticField } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function ros2MagneticField(frameId: string, sample: { readonly time: number; readonly magneticField: ArrayLike<number>; }): Ros2Message
```

## See Also

[`readRos2Twist`](readRos2Twist.md) · [`ros2Clock`](ros2Clock.md) · [`ros2DepthImage`](ros2DepthImage.md) · [`ros2Imu`](ros2Imu.md) · [`Ros2JointSample`](Ros2JointSample.md) · [`ros2JointState`](ros2JointState.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L77`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/messages.ts#L77)

<!-- END GENERATED -->
