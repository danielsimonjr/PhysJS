[PhysJS Reference](../../index.md) / [ROS 2](index.md) / Ros2BridgeOptions

# Ros2BridgeOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/ros2/bridge.ts:33`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/bridge.ts#L33)

**Usage**

```ts
interface Ros2BridgeOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Ros2BridgeOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Ros2BridgeOptions
```

## Public Members

<a id="member-publish"></a>
- `readonly publish?: readonly Ros2Topic[]` — *Unverified: no doc comment*
<a id="member-services"></a>
- `readonly services?: readonly Ros2Service[]` — Only these services may be called. Requires a server with CDR service support.
<a id="member-subscribe"></a>
- `readonly subscribe?: readonly Ros2Topic[]` — *Unverified: no doc comment*
<a id="member-onmessage"></a>
- `readonly onMessage?: (message: Ros2Delivery) => void` — *Unverified: no doc comment*
<a id="member-ontime"></a>
- `readonly onTime?: (nanoseconds: bigint) => void` — *Unverified: no doc comment*
<a id="member-onstatus"></a>
- `readonly onStatus?: (level: number, message: string) => void` — *Unverified: no doc comment*
<a id="member-onerror"></a>
- `readonly onError: (error: Error) => void` — Asynchronous errors after the handshake. A protocol or transport failure ends the session.
<a id="member-maxbufferedbytes"></a>
- `readonly maxBufferedBytes?: number` — Outgoing socket high-water mark in bytes. Defaults to 16 MiB.

## See Also

[`createRos2Bridge`](createRos2Bridge.md) · [`ROS2_BRIDGE_PROTOCOLS`](ROS2_BRIDGE_PROTOCOLS.md) · [`Ros2Delivery`](Ros2Delivery.md) · [`Ros2Socket`](Ros2Socket.md) · [`Ros2Topic`](Ros2Topic.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/bridge.ts#L33`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/bridge.ts#L33)

<!-- END GENERATED -->
