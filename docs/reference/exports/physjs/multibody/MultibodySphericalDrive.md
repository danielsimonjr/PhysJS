[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodySphericalDrive

# MultibodySphericalDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:55`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/model.ts#L55)

**Usage**

```ts
interface MultibodySphericalDrive
```

Quaternion PD drive with independent torque bounds along the parent axes.

## Import

```ts
import type { MultibodySphericalDrive } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodySphericalDrive
```

## Public Members

<a id="member-target"></a>
- `readonly target: NumericInput` — Target joint rotation, [w,x,y,z], relative to the rest pose.
<a id="member-speed"></a>
- `readonly speed?: NumericInput` — Relative angular velocity in parent axes, in rad/s.
<a id="member-stiffness"></a>
- `readonly stiffness: number` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-maxeffort"></a>
- `readonly maxEffort: number` — Torque bound per component, N m.

## See Also

[`createMultibody`](createMultibody.md) · [`Multibody`](Multibody.md) · [`MultibodyBase`](MultibodyBase.md) · [`MultibodyClosure`](MultibodyClosure.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDescriptor`](MultibodyDescriptor.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L55`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/model.ts#L55)

<!-- END GENERATED -->
