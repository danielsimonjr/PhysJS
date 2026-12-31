[PhysJS Reference](../../index.md) / [Core Types](index.md) / VoxelBlock

# VoxelBlock

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/collider.ts:158`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/core/src/types/collider.ts#L158)

**Usage**

```ts
interface VoxelBlock
```

A packed box. The integer upper bound is exclusive. Each hidden face patch is an axis, a sign and two bounding corners in box-local metres.

## Import

```ts
import type { VoxelBlock } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VoxelBlock
```

## Public Members

<a id="member-grid"></a>
- `readonly grid: VoxelGridHandle` — *Unverified: no doc comment*
<a id="member-min"></a>
- `readonly min: readonly number[]` — *Unverified: no doc comment*
<a id="member-max"></a>
- `readonly max: readonly number[]` — *Unverified: no doc comment*
<a id="member-hidden"></a>
- `readonly hidden: readonly (readonly [number, number, readonly number[], readonly number[]])[]` — *Unverified: no doc comment*
<a id="member-adjacent"></a>
- `readonly adjacent?: readonly { readonly body: BodyHandle; readonly collider: ColliderHandle; readonly offset: readonly number[]; readonly patch: VoxelBlock["hidden"][number]; }[]` — Cached faces at the rest shift. An empty list marks a linked box that may meet another chunk after motion.

## See Also

[`ChainCornerPolicy`](ChainCornerPolicy.md) · [`ChainHandle`](ChainHandle.md) · [`ChainRecord`](ChainRecord.md) · [`ColliderDescriptor`](ColliderDescriptor.md) · [`ColliderHandle`](ColliderHandle.md) · [`ColliderMassProperties`](ColliderMassProperties.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/collider.ts#L158`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/core/src/types/collider.ts#L158)

<!-- END GENERATED -->
