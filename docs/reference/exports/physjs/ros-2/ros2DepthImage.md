[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2DepthImage

# ros2DepthImage

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:111`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/messages.ts#L111)

**Usage**

```ts
ros2DepthImage(frameId, image)
```

Depth in metres. Infinity in the source is encoded as a quiet NaN (REP 118).

## Import

```ts
import { ros2DepthImage } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ros2DepthImage(frameId: string, image: DepthFrame): Ros2Message
```

## See Also

[`readRos2Twist`](readRos2Twist.md) · [`ros2Clock`](ros2Clock.md) · [`ros2Imu`](ros2Imu.md) · [`Ros2JointSample`](Ros2JointSample.md) · [`ros2JointState`](ros2JointState.md) · [`ros2Lidar`](ros2Lidar.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L111`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/messages.ts#L111)

<!-- END GENERATED -->
