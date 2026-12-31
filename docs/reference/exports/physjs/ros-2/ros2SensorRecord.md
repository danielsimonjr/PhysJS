[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2SensorRecord

# ros2SensorRecord

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/mcap.ts:123`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/mcap.ts#L123)

**Usage**

```ts
ros2SensorRecord(packet, topic, frameId)
```

Preserve capture and delivery times even when the application drains packets in batches.

## Import

```ts
import { ros2SensorRecord } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ros2SensorRecord(packet: SensorPacket, topic: string, frameId: string): Ros2Record
```

## See Also

[`encodeRos2Mcap`](encodeRos2Mcap.md) · [`ros2Definition`](ros2Definition.md) · [`Ros2Record`](Ros2Record.md) · [`streamRos2Mcap`](streamRos2Mcap.md) · [`validateRos2Topic`](validateRos2Topic.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/mcap.ts#L123`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/mcap.ts#L123)

<!-- END GENERATED -->
