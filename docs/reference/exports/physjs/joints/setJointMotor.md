[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointMotor

# setJointMotor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:520`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/joints.ts#L520)

**Usage**

```ts
setJointMotor(world, handle, speed, maxEffort)
```

Change a velocity motor, or omit both speed and maximum effort to turn it off.

## Import

```ts
import { setJointMotor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setJointMotor(world: World, handle: JointHandle, speed?: number, maxEffort?: number): void
```

## See Also

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getPogoState`](getPogoState.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L520`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/joints.ts#L520)

<!-- END GENERATED -->
