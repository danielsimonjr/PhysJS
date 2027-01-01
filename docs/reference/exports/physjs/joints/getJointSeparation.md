[PhysJS Reference](../../index.md) / [Joints](index.md) / getJointSeparation

# getJointSeparation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1357`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/joints.ts#L1357)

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

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1357`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/joints.ts#L1357)

<!-- END GENERATED -->
