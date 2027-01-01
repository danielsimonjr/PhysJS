[PhysJS Reference](../../index.md) / [ROS 2](index.md) / Ros2Socket

# Ros2Socket

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/ros2/bridge.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/bridge.ts#L10)

**Usage**

```ts
interface Ros2Socket
```

The subset of WebSocket required by the bridge. No DOM types are required.

## Import

```ts
import type { Ros2Socket } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Ros2Socket
```

## Public Members

<a id="member-binarytype"></a>
- `binaryType: string` — *Unverified: no doc comment*
<a id="member-protocol"></a>
- `readonly protocol: string` — *Unverified: no doc comment*
<a id="member-readystate"></a>
- `readonly readyState: number` — *Unverified: no doc comment*
<a id="member-bufferedamount"></a>
- `readonly bufferedAmount: number` — *Unverified: no doc comment*
<a id="member-send"></a>
- `send(data: string | Uint8Array<ArrayBuffer>): void` — *Unverified: no doc comment*
<a id="member-addeventlistener"></a>
- `addEventListener(name: 'message', listener: (event: { data: unknown; }) => void): void` — *Unverified: no doc comment*
- `addEventListener(name: 'close' | 'error', listener: () => void): void` — *Overload*
<a id="member-removeeventlistener"></a>
- `removeEventListener(name: 'message', listener: (event: { data: unknown; }) => void): void` — *Unverified: no doc comment*
- `removeEventListener(name: 'close' | 'error', listener: () => void): void` — *Overload*

## See Also

[`createRos2Bridge`](createRos2Bridge.md) · [`ROS2_BRIDGE_PROTOCOLS`](ROS2_BRIDGE_PROTOCOLS.md) · [`Ros2BridgeOptions`](Ros2BridgeOptions.md) · [`Ros2Delivery`](Ros2Delivery.md) · [`Ros2Topic`](Ros2Topic.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/bridge.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/bridge.ts#L10)

<!-- END GENERATED -->
