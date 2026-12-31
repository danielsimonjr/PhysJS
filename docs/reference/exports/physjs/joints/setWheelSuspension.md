[PhysJS Reference](../../index.md) / [Joints](index.md) / setWheelSuspension

# setWheelSuspension

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:751`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/joints/joints.ts#L751)

**Usage**

```ts
setWheelSuspension(world, handle, suspensionHertz, suspensionDampingRatio)
```

Set suspension frequency and damping ratio in place of absolute stiffness and damping.

## Import

```ts
import { setWheelSuspension } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function setWheelSuspension(world: World, handle: JointHandle, suspensionHertz: number, suspensionDampingRatio: number): void
```

## See Also

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getPogoState`](getPogoState.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L751`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/joints/joints.ts#L751)

<!-- END GENERATED -->
