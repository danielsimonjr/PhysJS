[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointCollideConnected

# setJointCollideConnected

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:470`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L470)

**Usage**

```ts
setJointCollideConnected(world, handle, collideConnected)
```

Allow or suppress contacts between the connected bodies. A different excluding joint can still block the pair. Wakes both bodies on a change.

## Import

```ts
import { setJointCollideConnected } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setJointCollideConnected(world: World, handle: JointHandle, collideConnected: boolean): void
```

## See Also

[`addJoint`](addJoint.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L470`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L470)

<!-- END GENERATED -->
