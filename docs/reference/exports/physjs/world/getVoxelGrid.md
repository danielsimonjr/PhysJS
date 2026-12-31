[PhysJS Reference](../../index.md) / [World](index.md) / getVoxelGrid

# getVoxelGrid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:213`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/voxels.ts#L213)

**Usage**

```ts
getVoxelGrid(world, id)
```

An independent copy of the sparse occupancy, packed handles and coupling links.

## Import

```ts
import { getVoxelGrid } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getVoxelGrid(world: World, id: VoxelGridHandle): VoxelGridRecord
```

## See Also

[`addVoxelGrid`](addVoxelGrid.md) · [`combineVoxelStates`](combineVoxelStates.md) · [`detachVoxelNeighbors`](detachVoxelNeighbors.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`getVoxel`](getVoxel.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L213`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/voxels.ts#L213)

<!-- END GENERATED -->
