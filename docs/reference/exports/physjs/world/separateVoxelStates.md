[PhysJS Reference](../../index.md) / [World](index.md) / separateVoxelStates

# separateVoxelStates

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:659`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/voxels.ts#L659)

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
- Source [`functions/src/world/voxels.ts#L659`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/voxels.ts#L659)

<!-- END GENERATED -->
