[PhysJS Reference](../../index.md) / [Joints](index.md) / JointFrameEdit

# JointFrameEdit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1054`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L1054)

**Usage**

```ts
interface JointFrameEdit
```

Updates to a joint's anchor points, axes or relative reference orientation.

## Import

```ts
import type { JointFrameEdit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface JointFrameEdit
```

## Public Members

<a id="member-space"></a>
- `readonly space?: "world" | "local"` — Whether supplied vectors and orientations are in world space or authored body-local space. Default 'world'.
<a id="member-anchora"></a>
- `readonly anchorA?: NumericInput` — New anchor on body A, metres.
<a id="member-anchorb"></a>
- `readonly anchorB?: NumericInput` — New anchor on body B, metres.
<a id="member-axis"></a>
- `readonly axis?: NumericInput` — New primary joint axis on body A (and body B unless universal).
<a id="member-secondaryaxis"></a>
- `readonly secondaryAxis?: NumericInput` — New secondary axis (body A Y-axis for generic, or body B journal axis for universal).
<a id="member-axle"></a>
- `readonly axle?: NumericInput` — New wheel spin axle (3D wheel only, perpendicular to axis).
<a id="member-reference"></a>
- `readonly reference?: NumericInput` — Relative rest orientation (`[angle]` in 2D, `[w, x, y, z]` in 3D). In `'world'` space this is the desired world orientation of B relative to A's current pose; in `'local'` space it is the authored relative rotation `conj(qA) * qB`.

## See Also

[`addJoint`](addJoint.md) · [`getCylindricalState`](getCylindricalState.md) · [`getJoint`](getJoint.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`getJointCoordinate`](getJointCoordinate.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1054`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/joints.ts#L1054)

<!-- END GENERATED -->
