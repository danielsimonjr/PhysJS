[PhysJS Reference](../../index.md) / [Core Types](index.md) / InteractionGroups

# InteractionGroups

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/collider.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collider.ts#L38)

**Usage**

```ts
interface InteractionGroups
```

Two-way collision or solver filter. Each mask may be an unsigned 32-bit `number` (`0..0xffffffff`) or an unsigned 64-bit `bigint` (`0n..0xffffffffffffffffn`). When both colliders share a non-zero signed 32-bit `groupIndex`, positive overrides the bitmasks to always allow and negative overrides to always exclude.

## Import

```ts
import type { InteractionGroups } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface InteractionGroups
```

## Public Members

<a id="member-membership"></a>
- `readonly membership: GroupMask` — *Unverified: no doc comment*
<a id="member-filter"></a>
- `readonly filter: GroupMask` — *Unverified: no doc comment*
<a id="member-groupindex"></a>
- `readonly groupIndex?: number` — *Unverified: no doc comment*

## See Also

[`ChainCornerPolicy`](ChainCornerPolicy.md) · [`ChainHandle`](ChainHandle.md) · [`ChainRecord`](ChainRecord.md) · [`ColliderDescriptor`](ColliderDescriptor.md) · [`ColliderHandle`](ColliderHandle.md) · [`ColliderMassProperties`](ColliderMassProperties.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/collider.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collider.ts#L38)

<!-- END GENERATED -->
