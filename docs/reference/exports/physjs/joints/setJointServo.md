[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointServo

# setJointServo

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:596`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L596)

**Usage**

```ts
setJointServo(world, handle, target, stiffness, damping, maxEffort)
```

Replace an axis velocity drive with a force-limited position servo.

## Import

```ts
import { setJointServo } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setJointServo(world: World, handle: JointHandle, target: number, stiffness: number, damping: number, maxEffort: number): void
```

## See Also

[`addJoint`](addJoint.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L596`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L596)

<!-- END GENERATED -->
