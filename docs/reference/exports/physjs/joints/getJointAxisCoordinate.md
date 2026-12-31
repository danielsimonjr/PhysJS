[PhysJS Reference](../../index.md) / [Joints](index.md) / getJointAxisCoordinate

# getJointAxisCoordinate

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:491`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/joints/joints.ts#L491)

**Usage**

```ts
getJointAxisCoordinate(world, handle, axis)
```

Current generic or spherical axis position and its time derivative.

## Import

```ts
import { getJointAxisCoordinate } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getJointAxisCoordinate(world: World, handle: JointHandle, axis: JointAxis): { position: number; speed: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getPogoState`](getPogoState.md) · [`getSphericalAngles`](getSphericalAngles.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L491`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/joints/joints.ts#L491)

<!-- END GENERATED -->
