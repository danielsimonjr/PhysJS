[PhysJS Reference](../../index.md) / [Joints](index.md) / addJoint

# addJoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:137`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L137)

**Usage**

```ts
addJoint(world, descriptor)
```

Adds a joint between two bodies and returns its handle.

## Import

```ts
import { addJoint } from '@danielsimonjr/physjs';
```

## Details

- ```ts addJoint(world, { type: 'hinge', bodyA: frame, bodyB: door, anchorA: [1, 1, 0], axis: [0, 1, 0] }); addJoint(world, { type: 'spring', bodyA: a, bodyB: b, anchorA: [0, 0, 0], anchorB: [0, 2, 0], stiffness: 100 }); ```
- The joint holds what its `JOINT_TYPES` row locks, from the poses at this call. Unless `collideConnected` is true the two bodies stop colliding. Box3D ordered steps preserve existing broadphase pairs on creation.

### TypeScript signatures

```ts
function addJoint(world: World, descriptor: JointDescriptor): JointHandle
```

## See Also

[`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getJointSeparation`](getJointSeparation.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L137`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L137)

<!-- END GENERATED -->
