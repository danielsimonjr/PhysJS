[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointTorqueThreshold

# setJointTorqueThreshold

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:585`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L585)

**Usage**

```ts
setJointTorqueThreshold(world, handle, threshold)
```

Set or clear a live joint's inclusive reaction torque threshold (N m) without waking bodies.

## Import

```ts
import { setJointTorqueThreshold } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setJointTorqueThreshold(world: World, handle: JointHandle, threshold: number | undefined): void
```

## See Also

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L585`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L585)

<!-- END GENERATED -->
