[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyDrive

# MultibodyDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:45`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/model.ts#L45)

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
- Source [`functions/src/multibody/model.ts#L45`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/model.ts#L45)

<!-- END GENERATED -->
