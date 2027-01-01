[PhysJS Reference](../../index.md) / [Joints](index.md) / getJointSeparation

# getJointSeparation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1326`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L1326)

**Usage**

```ts
getJointSeparation(world, handle)
```

Instantaneous linear (m) and angular (rad) constraint separation of a joint. Returns zero on free, slack or in-range degrees of freedom.

## Import

```ts
import { getJointSeparation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getJointSeparation(world: World, handle: JointHandle): JointSeparation
```

## See Also

[`addJoint`](addJoint.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1326`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L1326)

<!-- END GENERATED -->
