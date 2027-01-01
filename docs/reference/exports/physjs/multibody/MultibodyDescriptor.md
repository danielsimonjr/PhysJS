[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyDescriptor

# MultibodyDescriptor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:156`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L156)

**Usage**

```ts
interface MultibodyDescriptor
```

Description of a linked multibody system.

## Import

```ts
import type { MultibodyDescriptor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyDescriptor
```

## Public Members

<a id="member-gravity"></a>
- `readonly gravity?: NumericInput` — *Unverified: no doc comment*
<a id="member-floatingbase"></a>
- `readonly floatingBase?: MultibodyBase` — *Unverified: no doc comment*
<a id="member-links"></a>
- `readonly links: readonly MultibodyLink[]` — *Unverified: no doc comment*
<a id="member-loops"></a>
- `readonly loops?: readonly MultibodyLoop[]` — *Unverified: no doc comment*
<a id="member-planetaries"></a>
- `readonly planetaries?: readonly PlanetaryDescriptor<string>[]` — Three rotary link IDs, with at most one grounded port.
<a id="member-clutches"></a>
- `readonly clutches?: readonly ClutchDescriptor<string>[]` — *Unverified: no doc comment*
<a id="member-torqueconverters"></a>
- `readonly torqueConverters?: readonly TorqueConverterDescriptor<string>[]` — *Unverified: no doc comment*
<a id="member-shaftengines"></a>
- `readonly shaftEngines?: readonly ShaftEngineDescriptor<string>[]` — *Unverified: no doc comment*
<a id="member-shaftgearboxes"></a>
- `readonly shaftGearboxes?: readonly ShaftGearboxDescriptor<string>[]` — *Unverified: no doc comment*

## See Also

[`createMultibody`](createMultibody.md) · [`Multibody`](Multibody.md) · [`MultibodyBase`](MultibodyBase.md) · [`MultibodyClosure`](MultibodyClosure.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDrive`](MultibodyDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L156`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L156)

<!-- END GENERATED -->
