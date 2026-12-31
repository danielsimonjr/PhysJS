[PhysJS Reference](../../index.md) / [World](index.md) / combineVoxelStates

# combineVoxelStates

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:556`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/voxels.ts#L556)

**Usage**

```ts
combineVoxelStates(world, a, b, shift)
```

Join aligned disjoint chunks. Optional shift is the origin of B relative to A in integer cells. Physical edits propagate automatically in both directions.

## Import

```ts
import { combineVoxelStates } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function combineVoxelStates(world: World, a: VoxelGridHandle, b: VoxelGridHandle, shift?: NumericInput): void
```

## See Also

[`addVoxelGrid`](addVoxelGrid.md) · [`detachVoxelNeighbors`](detachVoxelNeighbors.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`getVoxel`](getVoxel.md) · [`getVoxelColliders`](getVoxelColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L556`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/voxels.ts#L556)

<!-- END GENERATED -->
