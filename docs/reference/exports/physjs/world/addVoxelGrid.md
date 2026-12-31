[PhysJS Reference](../../index.md) / [World](index.md) / addVoxelGrid

# addVoxelGrid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:491`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/voxels.ts#L491)

**Usage**

```ts
addVoxelGrid(world, body, data, voxelSize, options)
```

Attach a sparse grid. Duplicate input cells count once. Ordinary compound mass constraints apply, including after changes to the occupied cells.

## Import

```ts
import { addVoxelGrid } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function addVoxelGrid(world: World, body: BodyHandle, data: VoxelData, voxelSize: NumericInput, options?: VoxelOptions): VoxelGridHandle
```

## See Also

[`combineVoxelStates`](combineVoxelStates.md) · [`detachVoxelNeighbors`](detachVoxelNeighbors.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`getVoxel`](getVoxel.md) · [`getVoxelColliders`](getVoxelColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L491`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/voxels.ts#L491)

<!-- END GENERATED -->
