[PhysJS Reference](../../index.md) / [Multibody](index.md) / Multibody

# Multibody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:210`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/model.ts#L210)

**Usage**

```ts
interface Multibody
```

Topology and dynamic state of a linked system.

## Import

```ts
import type { Multibody } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Multibody
```

## Public Members

<a id="member-mimics"></a>
- `readonly mimics?: readonly MultibodyMimic[]` — *Unverified: no doc comment*
<a id="member-planetaries"></a>
- `readonly planetaries?: readonly PlanetaryRecord<number>[]` — *Unverified: no doc comment*
<a id="member-clutches"></a>
- `readonly clutches?: readonly ClutchRecord<number>[]` — *Unverified: no doc comment*
<a id="member-torqueconverters"></a>
- `readonly torqueConverters?: readonly TorqueConverterRecord<number>[]` — *Unverified: no doc comment*
<a id="member-shaftengines"></a>
- `readonly shaftEngines?: readonly ShaftEngineRecord<number>[]` — *Unverified: no doc comment*
<a id="member-shaftgearboxes"></a>
- `readonly shaftGearboxes?: readonly ShaftGearboxRecord<number>[]` — *Unverified: no doc comment*
<a id="member-links"></a>
- `readonly links: readonly MultibodyNode[]` — *Unverified: no doc comment*
<a id="member-loops"></a>
- `readonly loops?: readonly MultibodyClosure[]` — *Unverified: no doc comment*
<a id="member-gravity"></a>
- `readonly gravity: number[]` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: Float64Array<ArrayBufferLike>` — A quaternion per spherical joint and one value per scalar joint, preceded by [x,y,z,w,qx,qy,qz] for a floating base.
<a id="member-velocity"></a>
- `readonly velocity: Float64Array<ArrayBufferLike>` — Movable joint speeds, preceded by base linear and angular velocity when floating.
<a id="member-motoreffort"></a>
- `readonly motorEffort: Float64Array<ArrayBufferLike>` — Motor and stop reactions over the last step.
<a id="member-limitimpulse"></a>
- `readonly limitImpulse: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*

## See Also

[`createMultibody`](createMultibody.md) · [`MultibodyBase`](MultibodyBase.md) · [`MultibodyClosure`](MultibodyClosure.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDescriptor`](MultibodyDescriptor.md) · [`MultibodyDrive`](MultibodyDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L210`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/model.ts#L210)

<!-- END GENERATED -->
