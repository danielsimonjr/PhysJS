[PhysJS Reference](../../index.md) / [ROS 2](index.md) / streamRos2Mcap

# streamRos2Mcap

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/mcap.ts:141`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/ros2/mcap.ts#L141)

**Usage**

```ts
streamRos2Mcap(records)
```

Stream a ROS 2 MCAP file with inline schemas. Consume to completion to write the footer.

## Import

```ts
import { streamRos2Mcap } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function streamRos2Mcap(records: Iterable<Ros2Record>): Generator<Uint8Array>
```

## See Also

[`encodeRos2Mcap`](encodeRos2Mcap.md) · [`ros2Definition`](ros2Definition.md) · [`Ros2Record`](Ros2Record.md) · [`ros2SensorRecord`](ros2SensorRecord.md) · [`validateRos2Topic`](validateRos2Topic.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/mcap.ts#L141`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/ros2/mcap.ts#L141)

<!-- END GENERATED -->
