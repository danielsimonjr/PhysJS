[PhysJS Reference](../../index.md) / [Joints](index.md) / getCylindricalState

# getCylindricalState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:980`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L980)

**Usage**

```ts
getCylindricalState(world, handle)
```

Current axial translation/speed (m, m/s) and rotation angle/speed (rad, rad/s) of a `cylindrical` joint.

## Import

```ts
import { getCylindricalState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getCylindricalState(world: World, handle: JointHandle): { translation: number; linearSpeed: number; angle: number; angularSpeed: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L980`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L980)

<!-- END GENERATED -->
