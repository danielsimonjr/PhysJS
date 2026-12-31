[PhysJS Reference](../../index.md) / [ROS 2](index.md) / applyRos2RassorDriver

# applyRos2RassorDriver

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover-drive.ts:102`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/ros2/rover-drive.ts#L102)

**Usage**

```ts
applyRos2RassorDriver(robot, joints, data)
```

Apply only the addressed speed settings. Untouched joints keep their previous targets.

## Import

```ts
import { applyRos2RassorDriver } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyRos2RassorDriver(robot: UrdfRobot, joints: Ros2RassorJoints, data: Uint8Array): void
```

## See Also

[`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`Ros2RassorJoints`](Ros2RassorJoints.md) · [`Ros2ViperJoints`](Ros2ViperJoints.md) · [`ros2ViperState`](ros2ViperState.md) · [`Ros2ViperState`](Ros2ViperState-interface-2.md) · [`ros2ViperTorques`](ros2ViperTorques.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover-drive.ts#L102`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/ros2/rover-drive.ts#L102)

<!-- END GENERATED -->
