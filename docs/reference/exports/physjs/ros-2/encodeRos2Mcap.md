[PhysJS Reference](../../index.md) / [ROS 2](index.md) / encodeRos2Mcap

# encodeRos2Mcap

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/mcap.ts:212`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/mcap.ts#L212)

**Usage**

```ts
encodeRos2Mcap(records)
```

ROS 2 profile, uncompressed unchunked MCAP with inline schemas, no optional indexes or CRC.

## Import

```ts
import { encodeRos2Mcap } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function encodeRos2Mcap(records: Iterable<Ros2Record>): Uint8Array
```

## See Also

[`ros2Definition`](ros2Definition.md) · [`Ros2Record`](Ros2Record.md) · [`ros2SensorRecord`](ros2SensorRecord.md) · [`streamRos2Mcap`](streamRos2Mcap.md) · [`validateRos2Topic`](validateRos2Topic.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/mcap.ts#L212`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/mcap.ts#L212)

<!-- END GENERATED -->
