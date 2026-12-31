[PhysJS Reference](../../index.md) / [Joints](index.md) / getJointCoordinate

# getJointCoordinate

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:622`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/joints/joints.ts#L622)

**Usage**

```ts
getJointCoordinate(world, handle)
```

Instantaneous scalar position and speed. Hinges report radians, linear joints metres.

## Import

```ts
import { getJointCoordinate } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getJointCoordinate(world: World, handle: JointHandle): { position: number; speed: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getPogoState`](getPogoState.md) · [`getSphericalAngles`](getSphericalAngles.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L622`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/joints/joints.ts#L622)

<!-- END GENERATED -->
