[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointAxisLimits

# setJointAxisLimits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:555`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/joints/joints.ts#L555)

**Usage**

```ts
setJointAxisLimits(world, handle, axis, limits)
```

Replace a pair of axis stops. Omit the limits to release the stops.

## Import

```ts
import { setJointAxisLimits } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setJointAxisLimits(world: World, handle: JointHandle, axis: JointAxis, limits?: NumericInput): void
```

## See Also

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L555`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/joints/joints.ts#L555)

<!-- END GENERATED -->
