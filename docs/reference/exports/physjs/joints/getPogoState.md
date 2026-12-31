[PhysJS Reference](../../index.md) / [Joints](index.md) / getPogoState

# getPogoState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:691`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/joints/joints.ts#L691)

**Usage**

```ts
getPogoState(world, handle)
```

Current projected length (m), spring speed (m/s) and normal impulse (N s).

## Import

```ts
import { getPogoState } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getPogoState(world: World, handle: JointHandle): { length: number; velocity: number; impulse: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getSphericalAngles`](getSphericalAngles.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L691`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/joints/joints.ts#L691)

<!-- END GENERATED -->
