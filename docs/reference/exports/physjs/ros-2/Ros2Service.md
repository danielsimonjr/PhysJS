[PhysJS Reference](../../index.md) / [ROS 2](index.md) / Ros2Service

# Ros2Service

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/ros2/services.ts:3`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/ros2/services.ts#L3)

**Usage**

```ts
interface Ros2Service
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Ros2Service } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Ros2Service
```

## Public Members

<a id="member-name"></a>
- `readonly name: string` — Fully qualified name such as /controller/get_state.
<a id="member-type"></a>
- `readonly type: string` — ROS interface such as lifecycle_msgs/srv/GetState.

## See Also

[`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`createRos2Bridge`](createRos2Bridge.md) · [`createRos2ServiceHost`](createRos2ServiceHost.md) · [`createRos2VelocityController`](createRos2VelocityController.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/services.ts#L3`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/ros2/services.ts#L3)

<!-- END GENERATED -->
