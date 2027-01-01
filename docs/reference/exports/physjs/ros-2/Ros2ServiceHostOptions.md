[PhysJS Reference](../../index.md) / [ROS 2](index.md) / Ros2ServiceHostOptions

# Ros2ServiceHostOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/ros2/service-host.ts:23`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/service-host.ts#L23)

**Usage**

```ts
interface Ros2ServiceHostOptions
```

Options for hosting ROS 2 services over a Foxglove WebSocket v1 connection.

## Import

```ts
import type { Ros2ServiceHostOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Ros2ServiceHostOptions
```

## Public Members

<a id="member-name"></a>
- `readonly name?: string` — Server name announced in `serverInfo`. Defaults to `'PhysJS'`.
<a id="member-sessionid"></a>
- `readonly sessionId?: string` — *Unverified: no doc comment*
<a id="member-metadata"></a>
- `readonly metadata?: Readonly<Record<string, string>>` — *Unverified: no doc comment*
<a id="member-services"></a>
- `readonly services?: readonly Ros2HostedService[]` — *Unverified: no doc comment*
<a id="member-maxbufferedbytes"></a>
- `readonly maxBufferedBytes?: number` — Outgoing socket high-water mark in bytes. Defaults to 16 MiB.
<a id="member-onerror"></a>
- `readonly onError?: (error: Error) => void` — Asynchronous transport or framing errors after attach.
<a id="member-sendserverinfo"></a>
- `readonly sendServerInfo?: boolean` — Send `serverInfo` immediately on attach. Set `false` when sharing a socket that sends its own handshake.

## See Also

[`createRos2ServiceHost`](createRos2ServiceHost.md) · [`Ros2HostedService`](Ros2HostedService.md) · [`Ros2ServiceSchema`](Ros2ServiceSchema.md) · [`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`createRos2Bridge`](createRos2Bridge.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/service-host.ts#L23`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/service-host.ts#L23)

<!-- END GENERATED -->
