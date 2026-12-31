[PhysJS Reference](../../index.md) / [Joints](index.md) / getJointReaction

# getJointReaction

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:835`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/joints/joints.ts#L835)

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

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getPogoState`](getPogoState.md) · [`getSphericalAngles`](getSphericalAngles.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L835`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/joints/joints.ts#L835)

<!-- END GENERATED -->
