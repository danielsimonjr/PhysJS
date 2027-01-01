[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointEventThresholds

# setJointEventThresholds

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:551`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L551)

**Usage**

```ts
setJointEventThresholds(world, handle, thresholds?)
```

Configure non-destructive force and torque thresholds on a live joint for emitting `jointThreshold` events. Omitting a key (or passing `{}` / `undefined`) clears that threshold. Does not wake sleeping bodies or discard solver state.

## Import

```ts
import { setJointEventThresholds } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setJointEventThresholds(world: World, handle: JointHandle, thresholds?: JointEventThresholds): void
```

## See Also

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L551`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L551)

<!-- END GENERATED -->
