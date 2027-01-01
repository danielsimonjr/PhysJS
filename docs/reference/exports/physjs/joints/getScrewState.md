[PhysJS Reference](../../index.md) / [Joints](index.md) / getScrewState

# getScrewState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:886`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/joints.ts#L886)

**Usage**

```ts
getScrewState(world, handle)
```

Current helical translation/speed (m, m/s), unwrapped angle/speed (rad, rad/s) and pitch (m/rev) of a `screw` joint.

## Import

```ts
import { getScrewState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getScrewState(world: World, handle: JointHandle): { translation: number; linearSpeed: number; angle: number; angularSpeed: number; pitch: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L886`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/joints.ts#L886)

<!-- END GENERATED -->
