[PhysJS Reference](../../index.md) / [Joints](index.md) / getPogoState

# getPogoState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:691`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/joints/joints.ts#L691)

**Usage**

```ts
getPogoState(world, handle)
```

Current projected length (m), spring speed (m/s) and normal impulse (N s).

## Import

```ts
import { getPogoState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getPogoState(world: World, handle: JointHandle): { length: number; velocity: number; impulse: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getSphericalAngles`](getSphericalAngles.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L691`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/joints/joints.ts#L691)

<!-- END GENERATED -->
