[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointConstraintTuning

# setJointConstraintTuning

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:604`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L604)

**Usage**

```ts
setJointConstraintTuning(world, handle, tuning?)
```

Configure or clear soft constraint spring tuning (`hertz`, `dampingRatio`) on a live joint. Pass `undefined` to revert to solver defaults. Wakes both connected bodies.

## Import

```ts
import { setJointConstraintTuning } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setJointConstraintTuning(world: World, handle: JointHandle, tuning?: JointConstraintTuning): void
```

## See Also

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L604`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L604)

<!-- END GENERATED -->
