[PhysJS Reference](../../index.md) / [Joints](index.md) / getPogoState

# getPogoState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:951`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/joints.ts#L951)

**Usage**

```ts
getPogoState(world, handle)
```

Current projected length (m), spring speed (m/s) and normal impulse (N s).

## Import

```ts
import { getPogoState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getPogoState(world: World, handle: JointHandle): { length: number; velocity: number; impulse: number; }
```

## See Also

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L951`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/joints.ts#L951)

<!-- END GENERATED -->
