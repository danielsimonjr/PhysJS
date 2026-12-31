[PhysJS Reference](../../index.md) / [World](index.md) / voxels

# voxels

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:197`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/voxels.ts#L197)

**Usage**

```ts
voxels(data, voxelSize, options)
```

Produce plain solid descriptors for scenario assets or principalCompound. Use addVoxelGrid for editable occupancy and shared-face filtering.

## Import

```ts
import { voxels } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function voxels(data: VoxelData, voxelSize: NumericInput, options?: VoxelOptions): ColliderDescriptor[]
```

## See Also

[`addVoxelGrid`](addVoxelGrid.md) · [`combineVoxelStates`](combineVoxelStates.md) · [`detachVoxelNeighbors`](detachVoxelNeighbors.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`getVoxel`](getVoxel.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L197`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/voxels.ts#L197)

<!-- END GENERATED -->
