[PhysJS Reference](../../index.md) / [World](index.md) / setVoxels

# setVoxels

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:512`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/voxels.ts#L512)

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
- Source [`functions/src/world/voxels.ts#L512`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/voxels.ts#L512)

<!-- END GENERATED -->
