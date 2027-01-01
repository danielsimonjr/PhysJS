[PhysJS Reference](../../index.md) / [Core Types](index.md) / VoxelSettings

# VoxelSettings

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`core/src/types/collider.ts:187`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collider.ts#L187)

**Usage**

```ts
type VoxelSettings
```

Shared material and interaction settings for a sparse grid's packed solids.

## Import

```ts
import type { VoxelSettings } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type VoxelSettings = Omit<
  ColliderDescriptor,
  | 'shape'
  | 'offset'
  | 'rotation'
  | 'fixInternalEdges'
  | 'massModel'
  | 'massOverride'
  | 'oneSided'
  | 'cornerPolicy'
  | 'ghostBefore'
  | 'ghostAfter'
  | 'userData'
>;
```

## See Also

[`ChainCornerPolicy`](ChainCornerPolicy.md) · [`ChainHandle`](ChainHandle.md) · [`ChainRecord`](ChainRecord.md) · [`ColliderDescriptor`](ColliderDescriptor.md) · [`ColliderHandle`](ColliderHandle.md) · [`ColliderMassProperties`](ColliderMassProperties.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/collider.ts#L187`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collider.ts#L187)

<!-- END GENERATED -->
