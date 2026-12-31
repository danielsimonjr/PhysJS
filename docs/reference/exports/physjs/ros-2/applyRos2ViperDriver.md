[PhysJS Reference](../../index.md) / [ROS 2](index.md) / applyRos2ViperDriver

# applyRos2ViperDriver

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover-drive.ts:119`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/rover-drive.ts#L119)

**Usage**

```ts
applyRos2ViperDriver(robot, joints, state, dt)
```

Apply once before each rigid step. URDF limits can reduce requested efforts and speeds.

## Import

```ts
import { applyRos2ViperDriver } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyRos2ViperDriver(robot: UrdfRobot, joints: Ros2ViperJoints, state: Ros2ViperState, dt: number): void
```

## See Also

[`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`Ros2RassorJoints`](Ros2RassorJoints.md) · [`Ros2ViperJoints`](Ros2ViperJoints.md) · [`ros2ViperState`](ros2ViperState.md) · [`Ros2ViperState`](Ros2ViperState-interface-2.md) · [`ros2ViperTorques`](ros2ViperTorques.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover-drive.ts#L119`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/rover-drive.ts#L119)

<!-- END GENERATED -->
