[PhysJS Reference](../../index.md) / [ROS 2](index.md) / readRos2Twist

# readRos2Twist

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:262`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/messages.ts#L262)

**Usage**

```ts
readRos2Twist(data)
```

Decode an encapsulated ROS 2 Twist from an application-owned transport.

## Import

```ts
import { readRos2Twist } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function readRos2Twist(data: Uint8Array): { linear: number[]; angular: number[]; }
```

## See Also

[`ros2Clock`](ros2Clock.md) · [`ros2DepthImage`](ros2DepthImage.md) · [`ros2Imu`](ros2Imu.md) · [`Ros2JointSample`](Ros2JointSample.md) · [`ros2JointState`](ros2JointState.md) · [`ros2Lidar`](ros2Lidar.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L262`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/messages.ts#L262)

<!-- END GENERATED -->
