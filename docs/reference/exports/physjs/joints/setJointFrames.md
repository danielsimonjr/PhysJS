[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointFrames

# setJointFrames

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1156`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/joints/joints.ts#L1156)

**Usage**

```ts
setJointFrames(world, handle, edit)
```

Updates a joint's anchors, axes or relative reference orientation in place, keeping its handle, warm-start/graph assignment and settings intact, and wakes both connected bodies.

## Import

```ts
import { setJointFrames } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setJointFrames(world: World, handle: JointHandle, edit: JointFrameEdit): void
```

## See Also

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1156`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/joints/joints.ts#L1156)

<!-- END GENERATED -->
