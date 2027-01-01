[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2Radar

# ros2Radar

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:181`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/messages.ts#L181)

**Usage**

```ts
ros2Radar(frameId, scan)
```

Encode radar returns as a ROS 2 message.

## Import

```ts
import { ros2Radar } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ros2Radar(frameId: string, scan: ScanFrame<RadarReturn>): Ros2Message
```

## See Also

[`readRos2Twist`](readRos2Twist.md) · [`ros2Clock`](ros2Clock.md) · [`ros2DepthImage`](ros2DepthImage.md) · [`ros2Imu`](ros2Imu.md) · [`Ros2JointSample`](Ros2JointSample.md) · [`ros2JointState`](ros2JointState.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L181`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/messages.ts#L181)

<!-- END GENERATED -->
