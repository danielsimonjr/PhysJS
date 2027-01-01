[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyMimic

# MultibodyMimic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:198`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/model.ts#L198)

**Usage**

```ts
interface MultibodyMimic
```

Scalar coupling with optional backlash. A is the source link and B the follower. The one-element reaction arrays refer to the follower's coordinate.

## Import

```ts
import type { MultibodyMimic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyMimic
```

## Public Members

<a id="member-a"></a>
- `readonly a: number` — *Unverified: no doc comment*
<a id="member-b"></a>
- `readonly b: number` — *Unverified: no doc comment*
<a id="member-multiplier"></a>
- `readonly multiplier: number` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset: number` — *Unverified: no doc comment*
<a id="member-backlash"></a>
- `readonly backlash?: number` — *Unverified: no doc comment*
<a id="member-stabilization"></a>
- `readonly stabilization: number` — *Unverified: no doc comment*
<a id="member-impulse"></a>
- `readonly impulse: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*

## See Also

[`createMultibody`](createMultibody.md) · [`Multibody`](Multibody.md) · [`MultibodyBase`](MultibodyBase.md) · [`MultibodyClosure`](MultibodyClosure.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDescriptor`](MultibodyDescriptor.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L198`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/model.ts#L198)

<!-- END GENERATED -->
