[PhysJS Reference](../../index.md) / [ROS 2](index.md) / Ros2Delivery

# Ros2Delivery

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/ros2/bridge.ts:28`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/ros2/bridge.ts#L28)

**Usage**

```ts
interface Ros2Delivery
```

A log timestamp is independent of any acquisition timestamp in the CDR payload.

## Import

```ts
import type { Ros2Delivery } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Ros2Delivery
```

## Public Members

<a id="member-logtime"></a>
- `readonly logTime: bigint` — *Unverified: no doc comment*
<a id="member-data"></a>
- `readonly data: Uint8Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-topic"></a>
- `readonly topic: string` — *Unverified: no doc comment*
<a id="member-type"></a>
- `readonly type: Ros2Type` — *Unverified: no doc comment*

## See Also

[`createRos2Bridge`](createRos2Bridge.md) · [`ROS2_BRIDGE_PROTOCOLS`](ROS2_BRIDGE_PROTOCOLS.md) · [`Ros2BridgeOptions`](Ros2BridgeOptions.md) · [`Ros2Socket`](Ros2Socket.md) · [`Ros2Topic`](Ros2Topic.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/bridge.ts#L28`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/ros2/bridge.ts#L28)

<!-- END GENERATED -->
