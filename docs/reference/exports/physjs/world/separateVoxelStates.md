[PhysJS Reference](../../index.md) / [World](index.md) / separateVoxelStates

# separateVoxelStates

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:656`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/voxels.ts#L656)

**Usage**

```ts
separateVoxelStates(world, a, b)
```

Expose faces at the shared boundary and stop synchronizing future changes.

## Import

```ts
import { separateVoxelStates } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function separateVoxelStates(world: World, a: VoxelGridHandle, b: VoxelGridHandle): void
```

## See Also

[`addVoxelGrid`](addVoxelGrid.md) · [`combineVoxelStates`](combineVoxelStates.md) · [`detachVoxelNeighbors`](detachVoxelNeighbors.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`getVoxel`](getVoxel.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L656`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/voxels.ts#L656)

<!-- END GENERATED -->
