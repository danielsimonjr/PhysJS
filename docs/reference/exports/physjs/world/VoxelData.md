[PhysJS Reference](../../index.md) / [World](index.md) / VoxelData

# VoxelData

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/voxels.ts#L24)

**Usage**

```ts
type VoxelData
```

Rows and packed integers are grid indices. Packed floats are sample points relative to the grid origin, converted by flooring each coordinate / size.

## Import

```ts
import type { VoxelData } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
type VoxelData = readonly NumericInput[] | Int32Array | Float32Array | Float64Array;
```

## See Also

[`addVoxelGrid`](addVoxelGrid.md) · [`combineVoxelStates`](combineVoxelStates.md) · [`detachVoxelNeighbors`](detachVoxelNeighbors.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`getVoxel`](getVoxel.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/world/voxels.ts#L24)

<!-- END GENERATED -->
