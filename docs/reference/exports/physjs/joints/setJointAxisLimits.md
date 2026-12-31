[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointAxisLimits

# setJointAxisLimits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:460`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/joints.ts#L460)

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

[`addJoint`](addJoint.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md) · [`getPogoState`](getPogoState.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L460`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/joints/joints.ts#L460)

<!-- END GENERATED -->
