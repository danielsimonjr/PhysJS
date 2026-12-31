[PhysJS Reference](../../index.md) / [ROS 2](index.md) / createRos2Bridge

# createRos2Bridge

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/bridge.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/ros2/bridge.ts#L62)

**Usage**

```ts
createRos2Bridge(socket, options)
```

Attach before the first serverInfo frame. Use a dedicated application-owned socket. The caller is responsible for connection deadlines, closing the socket and reconnecting.

## Import

```ts
import { createRos2Bridge } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createRos2Bridge(socket: Ros2Socket, options: Ros2BridgeOptions): { ready: Promise<void>; readonly connected: boolean; readonly subscriptionCount: number; hasService: (name: string) => boolean; callService(name: string, request: Uint8Array, timeoutMs?: number): Promise<Uint8Array>; publish({ topic, message }: Ros2Record): boolean; dispose(): void; }
```

## See Also

[`ROS2_BRIDGE_PROTOCOLS`](ROS2_BRIDGE_PROTOCOLS.md) · [`Ros2BridgeOptions`](Ros2BridgeOptions.md) · [`Ros2Delivery`](Ros2Delivery.md) · [`Ros2Socket`](Ros2Socket.md) · [`Ros2Topic`](Ros2Topic.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/bridge.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/ros2/bridge.ts#L62)

<!-- END GENERATED -->
