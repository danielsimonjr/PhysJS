[PhysJS Reference](../../index.md) / [ROS 2](index.md) / Ros2ServiceSchema

# Ros2ServiceSchema

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/ros2/service-host.ts:8`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/service-host.ts#L8)

**Usage**

```ts
interface Ros2ServiceSchema
```

Request or response schema descriptor advertised over Foxglove WebSocket v1.

## Import

```ts
import type { Ros2ServiceSchema } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Ros2ServiceSchema
```

## Public Members

<a id="member-encoding"></a>
- `readonly encoding?: "cdr"` — *Unverified: no doc comment*
<a id="member-schemaname"></a>
- `readonly schemaName: string` — *Unverified: no doc comment*
<a id="member-schemaencoding"></a>
- `readonly schemaEncoding: string` — *Unverified: no doc comment*
<a id="member-schema"></a>
- `readonly schema: string` — *Unverified: no doc comment*

## See Also

[`createRos2ServiceHost`](createRos2ServiceHost.md) · [`Ros2HostedService`](Ros2HostedService.md) · [`Ros2ServiceHostOptions`](Ros2ServiceHostOptions.md) · [`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`createRos2Bridge`](createRos2Bridge.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/service-host.ts#L8`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/service-host.ts#L8)

<!-- END GENERATED -->
