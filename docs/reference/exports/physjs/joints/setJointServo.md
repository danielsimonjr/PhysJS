[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointServo

# setJointServo

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:532`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/joints/joints.ts#L532)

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

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getPogoState`](getPogoState.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L532`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/joints/joints.ts#L532)

<!-- END GENERATED -->
