[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyBase

# MultibodyBase

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:99`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/multibody/model.ts#L99)

**Usage**

```ts
interface MultibodyBase
```

An optional unconstrained root. All velocities are world-frame vectors.

## Import

```ts
import type { MultibodyBase } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyBase
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: number` — *Unverified: no doc comment*
<a id="member-inertia"></a>
- `readonly inertia: NumericInput` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position?: NumericInput` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — *Unverified: no doc comment*
<a id="member-linearvelocity"></a>
- `readonly linearVelocity?: NumericInput` — *Unverified: no doc comment*
<a id="member-angularvelocity"></a>
- `readonly angularVelocity?: NumericInput` — *Unverified: no doc comment*

## See Also

[`createMultibody`](createMultibody.md) · [`Multibody`](Multibody.md) · [`MultibodyClosure`](MultibodyClosure.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDescriptor`](MultibodyDescriptor.md) · [`MultibodyDrive`](MultibodyDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L99`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/multibody/model.ts#L99)

<!-- END GENERATED -->
