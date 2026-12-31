[PhysJS Reference](../../index.md) / [Joints](index.md) / getUniversalJointState

# getUniversalJointState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:471`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/joints/joints.ts#L471)

**Usage**

```ts
getUniversalJointState(world, handle)
```

Read the two journal axes and anchor positions in world space. Positive angular error means the angle between journals exceeds a right angle.

## Import

```ts
import { getUniversalJointState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getUniversalJointState(world: World, handle: JointHandle): { anchorA: number[]; anchorB: number[]; axisA: number[]; axisB: number[]; drift: number; error: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getPogoState`](getPogoState.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L471`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/joints/joints.ts#L471)

<!-- END GENERATED -->
