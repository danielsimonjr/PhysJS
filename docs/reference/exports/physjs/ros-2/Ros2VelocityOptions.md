[PhysJS Reference](../../index.md) / [ROS 2](index.md) / Ros2VelocityOptions

# Ros2VelocityOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/ros2/velocity.ts:6`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/velocity.ts#L6)

**Usage**

```ts
interface Ros2VelocityOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Ros2VelocityOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Ros2VelocityOptions
```

## Public Members

<a id="member-timeout"></a>
- `readonly timeout?: number` — Command lifetime in simulation seconds, starting at receipt. Default 0.25.
<a id="member-frame"></a>
- `readonly frame?: "body" | "world"` — Express an unstamped Twist in the moving body's frame (default) or the world frame.

## See Also

[`createRos2VelocityController`](createRos2VelocityController.md) · [`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`createRos2Bridge`](createRos2Bridge.md) · [`createRos2ServiceHost`](createRos2ServiceHost.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/velocity.ts#L6`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/velocity.ts#L6)

<!-- END GENERATED -->
