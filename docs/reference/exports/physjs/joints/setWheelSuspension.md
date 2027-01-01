[PhysJS Reference](../../index.md) / [Joints](index.md) / setWheelSuspension

# setWheelSuspension

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1011`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/joints/joints.ts#L1011)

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

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1011`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/joints/joints.ts#L1011)

<!-- END GENERATED -->
