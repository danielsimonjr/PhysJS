[PhysJS Reference](../../index.md) / [ROS 2](index.md) / createRos2ServiceHost

# createRos2ServiceHost

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/service-host.ts:162`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/service-host.ts#L162)

**Usage**

```ts
createRos2ServiceHost(socket, options?)
```

Host ROS 2 services over a Foxglove WebSocket v1 server socket. Advertises CDR services, dispatches incoming `ServiceCallRequest` frames (opcode 2) concurrently to registered handlers, and replies with `ServiceCallResponse` (opcode 3) or `serviceCallFailure` control frames.

## Import

```ts
import { createRos2ServiceHost } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createRos2ServiceHost(socket: Ros2Socket, options?: Ros2ServiceHostOptions): { readonly active: boolean; readonly serviceCount: number; hasService(serviceName: string): boolean; advertiseService(service: Ros2HostedService): number; unadvertiseService(serviceName: string): boolean; dispose(): void; }
```

## See Also

[`Ros2HostedService`](Ros2HostedService.md) · [`Ros2ServiceHostOptions`](Ros2ServiceHostOptions.md) · [`Ros2ServiceSchema`](Ros2ServiceSchema.md) · [`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`createRos2Bridge`](createRos2Bridge.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/service-host.ts#L162`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/service-host.ts#L162)

<!-- END GENERATED -->
