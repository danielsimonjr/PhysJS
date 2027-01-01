[PhysJS Reference](../../index.md) / [ROS 2](index.md) / Ros2Message

# Ros2Message

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:33`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/messages.ts#L33)

**Usage**

```ts
interface Ros2Message
```

ROS 2 message and its type information.

## Import

```ts
import type { Ros2Message } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Ros2Message
```

## Public Members

<a id="member-type"></a>
- `readonly type: Ros2Type` — *Unverified: no doc comment*
<a id="member-stamp"></a>
- `readonly stamp: bigint` — Acquisition time in nanoseconds, relative to the simulation epoch.
<a id="member-data"></a>
- `readonly data: Uint8Array<ArrayBufferLike>` — Encapsulated XCDR1 payload.

## See Also

[`readRos2Twist`](readRos2Twist.md) · [`ros2Clock`](ros2Clock.md) · [`ros2DepthImage`](ros2DepthImage.md) · [`ros2Imu`](ros2Imu.md) · [`Ros2JointSample`](Ros2JointSample.md) · [`ros2JointState`](ros2JointState.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L33`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/messages.ts#L33)

<!-- END GENERATED -->
