[PhysJS Reference](../../index.md) / [ROS 2](index.md) / createRos2VelocityController

# createRos2VelocityController

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/velocity.ts:14`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/ros2/velocity.ts#L14)

**Usage**

```ts
createRos2VelocityController(world, body, options)
```

Apply a ROS geometry_msgs/Twist to a kinematic body immediately before each rigid step.

## Import

```ts
import { createRos2VelocityController } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createRos2VelocityController(world: World, body: BodyHandle, options?: Ros2VelocityOptions): { receive(data: Uint8Array): void; apply(): boolean; stop: () => void; }
```

## See Also

[`Ros2VelocityOptions`](Ros2VelocityOptions.md) · [`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`createRos2Bridge`](createRos2Bridge.md) · [`createRos2ServiceHost`](createRos2ServiceHost.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/velocity.ts#L14`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/ros2/velocity.ts#L14)

<!-- END GENERATED -->
