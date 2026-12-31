[PhysJS Reference](../../index.md) / [Joints](index.md) / getJointCoordinate

# getJointCoordinate

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:622`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/joints/joints.ts#L622)

**Usage**

```ts
getJointCoordinate(world, handle)
```

Instantaneous scalar position and speed. Hinges report radians, linear joints metres.

## Import

```ts
import { getJointCoordinate } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getJointCoordinate(world: World, handle: JointHandle): { position: number; speed: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getPogoState`](getPogoState.md) · [`getSphericalAngles`](getSphericalAngles.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L622`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/joints/joints.ts#L622)

<!-- END GENERATED -->
