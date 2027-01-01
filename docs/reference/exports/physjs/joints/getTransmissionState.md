[PhysJS Reference](../../index.md) / [Joints](index.md) / getTransmissionState

# getTransmissionState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:701`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/joints.ts#L701)

**Usage**

```ts
getTransmissionState(world, handle)
```

Pitch geometry and signed surface speeds (m/s) along the common tangent. Returns undefined while there is no valid line of contact.

## Import

```ts
import { getTransmissionState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getTransmissionState(world: World, handle: JointHandle): { pointA: number[]; pointB: number[]; direction: number[]; speedA: number; speedB: number; slip: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L701`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/joints.ts#L701)

<!-- END GENERATED -->
