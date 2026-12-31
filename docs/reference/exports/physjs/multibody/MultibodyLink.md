[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyLink

# MultibodyLink

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:67`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/multibody/model.ts#L67)

**Usage**

```ts
interface MultibodyLink
```

A principal-axis rigid body and its joint to an earlier link or the fixed base.

## Import

```ts
import type { MultibodyLink } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyLink
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-parent"></a>
- `readonly parent?: string` — *Unverified: no doc comment*
<a id="member-type"></a>
- `readonly type: "fixed" | "hinge" | "spherical" | "revolute" | "prismatic"` — *Unverified: no doc comment*
<a id="member-origin"></a>
- `readonly origin?: NumericInput` — Position of the joint at zero displacement, in the parent's COM frame.
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — Orientation of this body's principal axes in the parent frame at zero.
<a id="member-axis"></a>
- `readonly axis?: NumericInput` — Direction in the parent frame. A planar revolute joint always uses +Z.
<a id="member-center"></a>
- `readonly center?: NumericInput` — Joint to COM, expressed in the child principal axes.
<a id="member-mass"></a>
- `readonly mass: number` — *Unverified: no doc comment*
<a id="member-inertia"></a>
- `readonly inertia: NumericInput` — *Unverified: no doc comment*
<a id="member-limits"></a>
- `readonly limits?: NumericInput` — *Unverified: no doc comment*
<a id="member-mimic"></a>
- `readonly mimic?: JointMimic` — Source is the link ID of another scalar joint on this mechanism.
<a id="member-coordinate"></a>
- `readonly coordinate?: number` — *Unverified: no doc comment*
<a id="member-speed"></a>
- `readonly speed?: number` — *Unverified: no doc comment*
<a id="member-drive"></a>
- `readonly drive?: MultibodyDrive` — *Unverified: no doc comment*
<a id="member-orientation"></a>
- `readonly orientation?: NumericInput` — Spherical only. Relative rotation from the rest orientation, [w,x,y,z].
<a id="member-angularvelocity"></a>
- `readonly angularVelocity?: NumericInput` — Spherical only. Relative angular velocity resolved in the parent axes.
<a id="member-coneangle"></a>
- `readonly coneAngle?: number` — Spherical swing half-angle in radians, about the given axis (default +X).
<a id="member-twistlimits"></a>
- `readonly twistLimits?: NumericInput` — Spherical signed twist interval in radians about the same axis.
<a id="member-sphericaldrive"></a>
- `readonly sphericalDrive?: MultibodySphericalDrive` — *Unverified: no doc comment*

## See Also

[`createMultibody`](createMultibody.md) · [`Multibody`](Multibody.md) · [`MultibodyBase`](MultibodyBase.md) · [`MultibodyClosure`](MultibodyClosure.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDescriptor`](MultibodyDescriptor.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L67`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/multibody/model.ts#L67)

<!-- END GENERATED -->
