[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointAxisMotor

# setJointAxisMotor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:450`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/joints.ts#L450)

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

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getPogoState`](getPogoState.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L450`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/joints.ts#L450)

<!-- END GENERATED -->
