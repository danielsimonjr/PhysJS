[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointLockedAxes

# setJointLockedAxes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:514`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/joints/joints.ts#L514)

**Usage**

```ts
setJointLockedAxes(world, handle, mask)
```

Change a generic joint's locked axes without changing its reference pose.

## Import

```ts
import { setJointLockedAxes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setJointLockedAxes(world: World, handle: JointHandle, mask: number): void
```

## See Also

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L514`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/joints/joints.ts#L514)

<!-- END GENERATED -->
