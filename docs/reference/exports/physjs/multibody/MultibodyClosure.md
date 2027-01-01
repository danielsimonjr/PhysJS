[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyClosure

# MultibodyClosure

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:126`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/model.ts#L126)

**Usage**

```ts
interface MultibodyClosure
```

Compiled loop and the last step's world reaction on endpoint B.

## Import

```ts
import type { MultibodyClosure } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyClosure
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-type"></a>
- `readonly type: "point" | "distance"` — *Unverified: no doc comment*
<a id="member-a"></a>
- `readonly a: number` — *Unverified: no doc comment*
<a id="member-b"></a>
- `readonly b: number` — *Unverified: no doc comment*
<a id="member-anchora"></a>
- `readonly anchorA: number[]` — *Unverified: no doc comment*
<a id="member-anchorb"></a>
- `readonly anchorB: number[]` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length: number` — *Unverified: no doc comment*
<a id="member-stabilization"></a>
- `readonly stabilization: number` — *Unverified: no doc comment*
<a id="member-impulse"></a>
- `readonly impulse: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*

## See Also

[`createMultibody`](createMultibody.md) · [`Multibody`](Multibody.md) · [`MultibodyBase`](MultibodyBase.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDescriptor`](MultibodyDescriptor.md) · [`MultibodyDrive`](MultibodyDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L126`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/model.ts#L126)

<!-- END GENERATED -->
