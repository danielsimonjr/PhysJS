[PhysJS Reference](../../index.md) / [World](index.md) / detachVoxelNeighbors

# detachVoxelNeighbors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/voxels.ts:678`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/voxels.ts#L678)

**Usage**

```ts
detachVoxelNeighbors(world, body)
```

Repair external neighbors before the owner's collider and slot handles disappear.

## Import

```ts
import { detachVoxelNeighbors } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function detachVoxelNeighbors(world: World, body: BodyHandle): void
```

## See Also

[`addVoxelGrid`](addVoxelGrid.md) · [`combineVoxelStates`](combineVoxelStates.md) · [`getBodyVoxelGrids`](getBodyVoxelGrids.md) · [`getParentVoxelGrid`](getParentVoxelGrid.md) · [`getVoxel`](getVoxel.md) · [`getVoxelColliders`](getVoxelColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/voxels.ts#L678`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/voxels.ts#L678)

<!-- END GENERATED -->
