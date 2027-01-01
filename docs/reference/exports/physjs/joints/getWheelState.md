[PhysJS Reference](../../index.md) / [Joints](index.md) / getWheelState

# getWheelState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1038`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L1038)

**Usage**

```ts
getWheelState(world, handle)
```

Signed suspension travel (m), steering angle (rad) and relative axle speed (rad/s).

## Import

```ts
import { getWheelState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getWheelState(world: World, handle: JointHandle): { travel: number; steeringAngle: number; spinSpeed: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1038`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L1038)

<!-- END GENERATED -->
