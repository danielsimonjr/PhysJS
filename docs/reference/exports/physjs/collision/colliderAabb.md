[PhysJS Reference](../../index.md) / [Collision](index.md) / colliderAabb

# colliderAabb

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/broadphase.ts:55`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/collision/broadphase.ts#L55)

**Usage**

```ts
colliderAabb(world, collider, margin)
```

The world bounding box of a collider, grown by `margin`.

## Import

```ts
import { colliderAabb } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function colliderAabb(world: World, collider: ColliderRecord, margin?: number): Aabb
```

## See Also

[`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`CastOptions`](CastOptions.md) · [`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`CastVisit`](CastVisit.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/broadphase.ts#L55`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/collision/broadphase.ts#L55)

<!-- END GENERATED -->
