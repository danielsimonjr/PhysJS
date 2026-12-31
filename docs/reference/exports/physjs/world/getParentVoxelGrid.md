[PhysJS Reference](../../index.md) / [World](index.md) / getParentVoxelGrid

# getParentVoxelGrid

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:224`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/voxels.ts#L224)

**Usage**

```ts
getParentVoxelGrid(world, collider)
```

Find the voxel grid that owns a collider.

## Import

```ts
import { getParentVoxelGrid } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getParentVoxelGrid(world: World, collider: ColliderHandle): VoxelGridHandle | undefined
```

## See Also

[`addVoxelGrid`](addVoxelGrid.md) · [`combineVoxelStates`](combineVoxelStates.md) · [`detachVoxelNeighbors`](detachVoxelNeighbors.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`getVoxel`](getVoxel.md) · [`getVoxelColliders`](getVoxelColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L224`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/voxels.ts#L224)

<!-- END GENERATED -->
