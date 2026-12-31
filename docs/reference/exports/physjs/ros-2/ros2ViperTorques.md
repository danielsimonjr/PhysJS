[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2ViperTorques

# ros2ViperTorques

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover-drive.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/rover-drive.ts#L62)

**Usage**

```ts
ros2ViperTorques(state, speeds)
```

Wheel torques in N m at the given forward speeds (rad/s).

## Import

```ts
import { ros2ViperTorques } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ros2ViperTorques(state: Ros2ViperState, speeds: readonly number[]): number[]
```

## See Also

[`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`Ros2RassorJoints`](Ros2RassorJoints.md) · [`Ros2ViperJoints`](Ros2ViperJoints.md) · [`ros2ViperState`](ros2ViperState.md) · [`Ros2ViperState`](Ros2ViperState-interface-2.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover-drive.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/ros2/rover-drive.ts#L62)

<!-- END GENERATED -->
