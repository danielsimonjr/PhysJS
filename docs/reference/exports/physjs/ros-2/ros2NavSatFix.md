[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2NavSatFix

# ros2NavSatFix

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:88`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/messages.ts#L88)

**Usage**

```ts
ros2NavSatFix(frameId, sample)
```

WGS84 latitude and longitude in degrees, ellipsoid height in metres.

## Import

```ts
import { ros2NavSatFix } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ros2NavSatFix(frameId: string, sample: { readonly time: number; readonly latitude: number; readonly longitude: number; readonly altitude: number; }): Ros2Message
```

## See Also

[`readRos2Twist`](readRos2Twist.md) · [`ros2Clock`](ros2Clock.md) · [`ros2DepthImage`](ros2DepthImage.md) · [`ros2Imu`](ros2Imu.md) · [`Ros2JointSample`](Ros2JointSample.md) · [`ros2JointState`](ros2JointState.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L88`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/messages.ts#L88)

<!-- END GENERATED -->
