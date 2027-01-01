[PhysJS Reference](../../index.md) / [Joints](index.md) / setWheelSuspension

# setWheelSuspension

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:980`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L980)

**Usage**

```ts
setWheelSuspension(world, handle, suspensionHertz, suspensionDampingRatio)
```

Set suspension frequency and damping ratio in place of absolute stiffness and damping.

## Import

```ts
import { setWheelSuspension } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setWheelSuspension(world: World, handle: JointHandle, suspensionHertz: number, suspensionDampingRatio: number): void
```

## See Also

[`addJoint`](addJoint.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L980`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L980)

<!-- END GENERATED -->
