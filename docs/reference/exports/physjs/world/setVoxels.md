[PhysJS Reference](../../index.md) / [World](index.md) / setVoxels

# setVoxels

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:509`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/voxels.ts#L509)

**Usage**

```ts
setVoxels(world, id, edits)
```

Apply an atomic batch, with the last edit for each cell taking precedence. Coupled neighbors update automatically before this function returns.

## Import

```ts
import { setVoxels } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setVoxels(world: World, id: VoxelGridHandle, edits: readonly VoxelEdit[]): void
```

## See Also

[`addVoxelGrid`](addVoxelGrid.md) · [`combineVoxelStates`](combineVoxelStates.md) · [`detachVoxelNeighbors`](detachVoxelNeighbors.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`getVoxel`](getVoxel.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L509`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/voxels.ts#L509)

<!-- END GENERATED -->
