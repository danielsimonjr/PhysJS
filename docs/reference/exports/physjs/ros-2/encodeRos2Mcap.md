[PhysJS Reference](../../index.md) / [ROS 2](index.md) / encodeRos2Mcap

# encodeRos2Mcap

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/mcap.ts:212`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/ros2/mcap.ts#L212)

**Usage**

```ts
encodeRos2Mcap(records)
```

ROS 2 profile, uncompressed unchunked MCAP with inline schemas, no optional indexes or CRC.

## Import

```ts
import { encodeRos2Mcap } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function encodeRos2Mcap(records: Iterable<Ros2Record>): Uint8Array
```

## See Also

[`ros2Definition`](ros2Definition.md) · [`Ros2Record`](Ros2Record.md) · [`ros2SensorRecord`](ros2SensorRecord.md) · [`streamRos2Mcap`](streamRos2Mcap.md) · [`validateRos2Topic`](validateRos2Topic.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/mcap.ts#L212`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/ros2/mcap.ts#L212)

<!-- END GENERATED -->
