[PhysJS Reference](../../index.md) / [Collision](index.md) / colliderAabb

# colliderAabb

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/broadphase.ts:87`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/broadphase.ts#L87)

**Usage**

```ts
colliderAabb(world, collider, margin?)
```

The world bounding box of a collider, grown by `margin`.

## Import

```ts
import { colliderAabb } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function colliderAabb(world: World, collider: ColliderRecord, margin?: number): Aabb
```

## See Also

[`getBodyAabb`](getBodyAabb.md) · [`resetBroadphaseTree`](resetBroadphaseTree.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/broadphase.ts#L87`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/broadphase.ts#L87)

<!-- END GENERATED -->
