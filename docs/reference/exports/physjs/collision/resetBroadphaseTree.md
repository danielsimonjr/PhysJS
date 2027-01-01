[PhysJS Reference](../../index.md) / [Collision](index.md) / resetBroadphaseTree

# resetBroadphaseTree

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/broadphase.ts:306`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/broadphase.ts#L306)

**Usage**

```ts
resetBroadphaseTree(world)
```

Discard the derived broadphase. Rebuild from the live colliders on its next use.

## Import

```ts
import { resetBroadphaseTree } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function resetBroadphaseTree(world: World): void
```

## See Also

[`colliderAabb`](colliderAabb.md) · [`getBodyAabb`](getBodyAabb.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/broadphase.ts#L306`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/broadphase.ts#L306)

<!-- END GENERATED -->
