[PhysJS Reference](../../index.md) / [Joints](index.md) / getJointReaction

# getJointReaction

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1428`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L1428)

**Usage**

```ts
getJointReaction(world, handle, source)
```

Last step's mean force (N) and pure couple (N m) on B at its anchor, world frame.

## Import

```ts
import { getJointReaction } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getJointReaction(world: World, handle: JointHandle, source?: "motor" | "spring" | "steering" | "mimic" | "planetary" | "clutch" | "torqueConverter" | "shaftEngine" | "shaftGearbox"): { force: number[]; torque: number[]; }
```

## See Also

[`addJoint`](addJoint.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointSeparation`](getJointSeparation.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1428`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L1428)

<!-- END GENERATED -->
