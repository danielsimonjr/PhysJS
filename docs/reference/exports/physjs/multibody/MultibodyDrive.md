[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyDrive

# MultibodyDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:52`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/multibody/model.ts#L52)

**Usage**

```ts
interface MultibodyDrive
```

Joint-space PD servo. Target and speed use radians or metres.

## Import

```ts
import type { MultibodyDrive } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyDrive
```

## Public Members

<a id="member-target"></a>
- `readonly target: number` — *Unverified: no doc comment*
<a id="member-speed"></a>
- `readonly speed?: number` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-maxeffort"></a>
- `readonly maxEffort: number` — Absolute torque (N m) or force (N) bound.

## See Also

[`createMultibody`](createMultibody.md) · [`Multibody`](Multibody.md) · [`MultibodyBase`](MultibodyBase.md) · [`MultibodyClosure`](MultibodyClosure.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDescriptor`](MultibodyDescriptor.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L52`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/multibody/model.ts#L52)

<!-- END GENERATED -->
