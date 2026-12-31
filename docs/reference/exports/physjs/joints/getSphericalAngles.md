[PhysJS Reference](../../index.md) / [Joints](index.md) / getSphericalAngles

# getSphericalAngles

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:740`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/joints/joints.ts#L740)

**Usage**

```ts
getSphericalAngles(world, handle)
```

Current swing angle and signed twist from the reference orientation, in radians.

## Import

```ts
import { getSphericalAngles } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getSphericalAngles(world: World, handle: JointHandle): { coneAngle: number; twistAngle: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getPogoState`](getPogoState.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L740`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/joints/joints.ts#L740)

<!-- END GENERATED -->
