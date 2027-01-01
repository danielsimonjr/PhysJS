[PhysJS Reference](../../index.md) / [ROS 2](index.md) / Ros2JointSample

# Ros2JointSample

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:226`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/ros2/messages.ts#L226)

**Usage**

```ts
interface Ros2JointSample
```

Values of the joints at one sample time.

## Import

```ts
import type { Ros2JointSample } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Ros2JointSample
```

## Public Members

<a id="member-time"></a>
- `readonly time: number` — *Unverified: no doc comment*
<a id="member-names"></a>
- `readonly names: readonly string[]` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position?: ArrayLike<number>` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity?: ArrayLike<number>` — *Unverified: no doc comment*
<a id="member-effort"></a>
- `readonly effort?: ArrayLike<number>` — *Unverified: no doc comment*

## See Also

[`readRos2Twist`](readRos2Twist.md) · [`ros2Clock`](ros2Clock.md) · [`ros2DepthImage`](ros2DepthImage.md) · [`ros2Imu`](ros2Imu.md) · [`ros2JointState`](ros2JointState.md) · [`ros2Lidar`](ros2Lidar.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L226`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/ros2/messages.ts#L226)

<!-- END GENERATED -->
