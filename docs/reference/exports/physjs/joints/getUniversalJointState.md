[PhysJS Reference](../../index.md) / [Joints](index.md) / getUniversalJointState

# getUniversalJointState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:535`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L535)

**Usage**

```ts
getUniversalJointState(world, handle)
```

Read the two journal axes and anchor positions in world space. Positive angular error means the angle between journals exceeds a right angle.

## Import

```ts
import { getUniversalJointState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getUniversalJointState(world: World, handle: JointHandle): { anchorA: number[]; anchorB: number[]; axisA: number[]; axisB: number[]; drift: number; error: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L535`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L535)

<!-- END GENERATED -->
