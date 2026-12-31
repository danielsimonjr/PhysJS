[PhysJS Reference](../../index.md) / [ROS 2](index.md) / Ros2Record

# Ros2Record

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/ros2/mcap.ts:98`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/mcap.ts#L98)

**Usage**

```ts
interface Ros2Record
```

ROS 2 message record for an MCAP stream.

## Import

```ts
import type { Ros2Record } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Ros2Record
```

## Public Members

<a id="member-topic"></a>
- `readonly topic: string` — *Unverified: no doc comment*
<a id="member-message"></a>
- `readonly message: Ros2Message` — *Unverified: no doc comment*
<a id="member-received"></a>
- `readonly received?: number` — Time of receipt, seconds. Omit to use the acquisition stamp.

## See Also

[`encodeRos2Mcap`](encodeRos2Mcap.md) · [`ros2Definition`](ros2Definition.md) · [`ros2SensorRecord`](ros2SensorRecord.md) · [`streamRos2Mcap`](streamRos2Mcap.md) · [`validateRos2Topic`](validateRos2Topic.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/mcap.ts#L98`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/mcap.ts#L98)

<!-- END GENERATED -->
