[PhysJS Reference](../../index.md) / [ROS 2](index.md) / Ros2HostedService

# Ros2HostedService

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/ros2/service-host.ts:16`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/service-host.ts#L16)

**Usage**

```ts
interface Ros2HostedService
```

One hosted ROS 2 service binding with its XCDR1 request/response handler.

## Import

```ts
import type { Ros2HostedService } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Ros2HostedService
```

## Public Members

<a id="member-handler"></a>
- `readonly handler: (request: Uint8Array) => Uint8Array | Promise<Uint8Array>` — *Unverified: no doc comment*
<a id="member-request"></a>
- `readonly request?: Ros2ServiceSchema` — *Unverified: no doc comment*
<a id="member-response"></a>
- `readonly response?: Ros2ServiceSchema` — *Unverified: no doc comment*
<a id="member-name"></a>
- `readonly name: string` — Fully qualified name such as /controller/get_state.
<a id="member-type"></a>
- `readonly type: string` — ROS interface such as lifecycle_msgs/srv/GetState.

## See Also

[`createRos2ServiceHost`](createRos2ServiceHost.md) · [`Ros2ServiceHostOptions`](Ros2ServiceHostOptions.md) · [`Ros2ServiceSchema`](Ros2ServiceSchema.md) · [`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`createRos2Bridge`](createRos2Bridge.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/service-host.ts#L16`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/service-host.ts#L16)

<!-- END GENERATED -->
