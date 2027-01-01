[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointServo

# setJointServo

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:627`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/joints.ts#L627)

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

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L627`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/joints.ts#L627)

<!-- END GENERATED -->
