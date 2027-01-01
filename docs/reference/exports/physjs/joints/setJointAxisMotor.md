[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointAxisMotor

# setJointAxisMotor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:514`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L514)

**Usage**

```ts
setJointAxisMotor(world, handle, axis, motor)
```

Replace a single generic or spherical motor. Omit the command to disengage it.

## Import

```ts
import { setJointAxisMotor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setJointAxisMotor(world: World, handle: JointHandle, axis: JointAxis, motor?: JointAxisMotor): void
```

## See Also

[`addJoint`](addJoint.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L514`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L514)

<!-- END GENERATED -->
