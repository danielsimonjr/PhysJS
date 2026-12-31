[PhysJS Reference](../../index.md) / [World](index.md) / realignVoxelStates

# realignVoxelStates

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:619`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/voxels.ts#L619)

**Usage**

```ts
realignVoxelStates(world, a, b)
```

Adopt the current relative shift for future occupancy edits and cached patches. An invalid alignment or overlap leaves both grids untouched.

## Import

```ts
import { realignVoxelStates } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function realignVoxelStates(world: World, a: VoxelGridHandle, b: VoxelGridHandle): void
```

## See Also

[`addVoxelGrid`](addVoxelGrid.md) · [`combineVoxelStates`](combineVoxelStates.md) · [`detachVoxelNeighbors`](detachVoxelNeighbors.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`getVoxel`](getVoxel.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L619`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/voxels.ts#L619)

<!-- END GENERATED -->
