[PhysJS Reference](../../index.md) / [Joints](index.md) / setCylindricalAngularMotor

# setCylindricalAngularMotor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:889`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L889)

**Usage**

```ts
setCylindricalAngularMotor(world, handle, speed?, maxTorque?)
```

Update the rotary velocity motor on a `cylindrical` joint, or omit both arguments to disengage.

## Import

```ts
import { setCylindricalAngularMotor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setCylindricalAngularMotor(world: World, handle: JointHandle, speed?: number, maxTorque?: number): void
```

## See Also

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L889`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L889)

<!-- END GENERATED -->
