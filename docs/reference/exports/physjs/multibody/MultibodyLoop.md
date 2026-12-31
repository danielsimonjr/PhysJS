[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyLoop

# MultibodyLoop

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:110`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/multibody/model.ts#L110)

**Usage**

```ts
interface MultibodyLoop
```

A bilateral constraint between two link points or a link point and the world.

## Import

```ts
import type { MultibodyLoop } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MultibodyLoop
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-type"></a>
- `readonly type: "point" | "distance"` — *Unverified: no doc comment*
<a id="member-linka"></a>
- `readonly linkA: string` — *Unverified: no doc comment*
<a id="member-linkb"></a>
- `readonly linkB?: string` — Leave out to fix anchorB in the world frame.
<a id="member-anchora"></a>
- `readonly anchorA?: NumericInput` — Offsets in each link's COM frame, defaulting to the origin.
<a id="member-anchorb"></a>
- `readonly anchorB?: NumericInput` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length?: number` — Positive separation in metres, required only for distance loops.
<a id="member-stabilization"></a>
- `readonly stabilization?: number` — Fraction of closure error to remove per substep, in [0,1]. Defaults to 0.25.

## See Also

[`createMultibody`](createMultibody.md) · [`Multibody`](Multibody.md) · [`MultibodyBase`](MultibodyBase.md) · [`MultibodyClosure`](MultibodyClosure.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDescriptor`](MultibodyDescriptor.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L110`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/multibody/model.ts#L110)

<!-- END GENERATED -->
