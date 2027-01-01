[PhysJS Reference](../../index.md) / [Joints](index.md) / getJointAxisCoordinate

# getJointAxisCoordinate

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:555`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L555)

**Usage**

```ts
getJointAxisCoordinate(world, handle, axis)
```

Current generic or spherical axis position and its time derivative.

## Import

```ts
import { getJointAxisCoordinate } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getJointAxisCoordinate(world: World, handle: JointHandle, axis: JointAxis): { position: number; speed: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getJointSeparation`](getJointSeparation.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L555`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L555)

<!-- END GENERATED -->
