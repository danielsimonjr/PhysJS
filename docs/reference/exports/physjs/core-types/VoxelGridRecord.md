[PhysJS Reference](../../index.md) / [Core Types](index.md) / VoxelGridRecord

# VoxelGridRecord

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/collider.ts:203`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collider.ts#L203)

**Usage**

```ts
interface VoxelGridRecord
```

Stored voxel grid and its collider associations.

## Import

```ts
import type { VoxelGridRecord } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VoxelGridRecord
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-origin"></a>
- `readonly origin: readonly number[]` — *Unverified: no doc comment*
<a id="member-voxelsize"></a>
- `readonly voxelSize: readonly number[]` — *Unverified: no doc comment*
<a id="member-cells"></a>
- `readonly cells: readonly (readonly number[])[]` — *Unverified: no doc comment*
<a id="member-settings"></a>
- `readonly settings: VoxelSettings` — *Unverified: no doc comment*
<a id="member-neighbors"></a>
- `readonly neighbors: readonly VoxelGridHandle[]` — *Unverified: no doc comment*
<a id="member-surfaceneighbors"></a>
- `readonly surfaceNeighbors?: readonly VoxelGridHandle[]` — Subset of neighbors using live coplanar faces instead of a common lattice.
<a id="member-neighborshifts"></a>
- `readonly neighborShifts?: ReadonlyMap<VoxelGridHandle, readonly number[]>` — Rest offsets in cells for links to grids on other bodies, keyed by grid.
<a id="member-handles"></a>
- `readonly handles: readonly ColliderHandle[]` — *Unverified: no doc comment*

## See Also

[`ChainCornerPolicy`](ChainCornerPolicy.md) · [`ChainHandle`](ChainHandle.md) · [`ChainRecord`](ChainRecord.md) · [`ColliderDescriptor`](ColliderDescriptor.md) · [`ColliderHandle`](ColliderHandle.md) · [`ColliderMassProperties`](ColliderMassProperties.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/collider.ts#L203`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collider.ts#L203)

<!-- END GENERATED -->
