[PhysJS Reference](../../index.md) / [World](index.md) / addVoxelGrid

# addVoxelGrid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:488`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/voxels.ts#L488)

**Usage**

```ts
addVoxelGrid(world, body, data, voxelSize, options)
```

Attach a sparse grid. Duplicate input cells count once. Ordinary compound mass constraints apply, including after changes to the occupied cells.

## Import

```ts
import { addVoxelGrid } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function addVoxelGrid(world: World, body: BodyHandle, data: VoxelData, voxelSize: NumericInput, options?: VoxelOptions): VoxelGridHandle
```

## See Also

[`combineVoxelStates`](combineVoxelStates.md) · [`detachVoxelNeighbors`](detachVoxelNeighbors.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`getVoxel`](getVoxel.md) · [`getVoxelColliders`](getVoxelColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L488`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/voxels.ts#L488)

<!-- END GENERATED -->
