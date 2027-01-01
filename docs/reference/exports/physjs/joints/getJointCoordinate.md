[PhysJS Reference](../../index.md) / [Joints](index.md) / getJointCoordinate

# getJointCoordinate

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:697`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L697)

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

[`addJoint`](addJoint.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getJointSeparation`](getJointSeparation.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L697`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L697)

<!-- END GENERATED -->
