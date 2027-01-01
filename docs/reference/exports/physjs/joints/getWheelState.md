[PhysJS Reference](../../index.md) / [Joints](index.md) / getWheelState

# getWheelState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1069`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/joints.ts#L1069)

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

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1069`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/joints.ts#L1069)

<!-- END GENERATED -->
