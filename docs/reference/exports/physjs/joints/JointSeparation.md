[PhysJS Reference](../../index.md) / [Joints](index.md) / JointSeparation

# JointSeparation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1107`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/joints/joints.ts#L1107)

**Usage**

```ts
interface JointSeparation
```

Instantaneous linear (m) and angular (rad) constraint separation of a joint.

## Import

```ts
import type { JointSeparation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface JointSeparation
```

## Public Members

<a id="member-linear"></a>
- `readonly linear: number` — Linear constraint error in metres (>= 0).
<a id="member-angular"></a>
- `readonly angular: number` — Angular constraint error in radians (>= 0).

## See Also

[`addJoint`](addJoint.md) · [`getBodyJoints`](getBodyJoints.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1107`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/joints/joints.ts#L1107)

<!-- END GENERATED -->
