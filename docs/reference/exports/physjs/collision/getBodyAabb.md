[PhysJS Reference](../../index.md) / [Collision](index.md) / getBodyAabb

# getBodyAabb

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/broadphase.ts:136`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/broadphase.ts#L136)

**Usage**

```ts
getBodyAabb(world, body, margin?)
```

Union world bounding box of all enabled colliders attached to `body`, grown by `margin`. Returns `undefined` when the body has no enabled colliders. Side-effect free; inspects disabled bodies while skipping disabled colliders.

## Import

```ts
import { getBodyAabb } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getBodyAabb(world: World, body: BodyHandle, margin?: number): Aabb | undefined
```

## See Also

[`colliderAabb`](colliderAabb.md) · [`resetBroadphaseTree`](resetBroadphaseTree.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/broadphase.ts#L136`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/broadphase.ts#L136)

<!-- END GENERATED -->
