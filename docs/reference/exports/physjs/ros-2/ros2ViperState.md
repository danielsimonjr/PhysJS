[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2ViperState

# ros2ViperState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover-drive.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/rover-drive.ts#L35)

**Usage**

```ts
ros2ViperState(previous, bytes)
```

Apply one command to a copy of the prior settings. Omit bytes to hold the last command.

## Import

```ts
import { ros2ViperState } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function ros2ViperState(previous?: Ros2ViperState, bytes?: Uint8Array): Ros2ViperState
```

## See Also

[`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`Ros2RassorJoints`](Ros2RassorJoints.md) · [`Ros2ViperJoints`](Ros2ViperJoints.md) · [`Ros2ViperState`](Ros2ViperState-interface-2.md) · [`ros2ViperTorques`](ros2ViperTorques.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover-drive.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/ros2/rover-drive.ts#L35)

<!-- END GENERATED -->
