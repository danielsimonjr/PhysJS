[PhysJS Reference](../../index.md) / [Collision](index.md) / createSimplexCache

# createSimplexCache

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/simplex-cache.ts:51`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/simplex-cache.ts#L51)

**Usage**

```ts
createSimplexCache()
```

Create an empty simplex cache for shapeDistance and timeOfImpact. A cache can be reused with new poses or geometry. Failed queries leave it intact.

## Import

```ts
import { createSimplexCache } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createSimplexCache(): SimplexCache
```

## See Also

[`SimplexCache`](SimplexCache.md) · [`SimplexCacheStats`](SimplexCacheStats.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/simplex-cache.ts#L51`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/simplex-cache.ts#L51)

<!-- END GENERATED -->
