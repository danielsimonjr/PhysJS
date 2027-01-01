[PhysJS Reference](../../index.md) / [ROS 2](index.md) / Ros2ServiceSchema

# Ros2ServiceSchema

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/ros2/service-host.ts:8`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/service-host.ts#L8)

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
- Source [`functions/src/ros2/service-host.ts#L8`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/service-host.ts#L8)

<!-- END GENERATED -->
