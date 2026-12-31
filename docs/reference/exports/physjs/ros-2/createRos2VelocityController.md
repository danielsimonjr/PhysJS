[PhysJS Reference](../../index.md) / [ROS 2](index.md) / createRos2VelocityController

# createRos2VelocityController

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/velocity.ts:14`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/velocity.ts#L14)

**Usage**

```ts
createRos2VelocityController(world, body, options)
```

Apply a ROS geometry_msgs/Twist to a kinematic body immediately before each rigid step.

## Import

```ts
import { createRos2VelocityController } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function createRos2VelocityController(world: World, body: BodyHandle, options?: Ros2VelocityOptions): { receive(data: Uint8Array): void; apply(): boolean; stop: () => void; }
```

## See Also

[`Ros2VelocityOptions`](Ros2VelocityOptions.md) · [`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`createRos2Bridge`](createRos2Bridge.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md) · [`readRos2ChangeState`](readRos2ChangeState.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/velocity.ts#L14`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/velocity.ts#L14)

<!-- END GENERATED -->
