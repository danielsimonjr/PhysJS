[PhysJS Reference](../../index.md) / [Collision](index.md) / SimplexCache

# SimplexCache

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/simplex-cache.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/simplex-cache.ts#L20)

**Usage**

```ts
interface SimplexCache
```

Opaque, reusable cache for one pair. Create one with createSimplexCache().

## Import

```ts
import type { SimplexCache } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SimplexCache
```

## Public Members

<a id="member-count"></a>
- `readonly count: number` — Vertex pairs in the last separating simplex, or zero if empty.
<a id="member-stats"></a>
- `readonly stats: SimplexCacheStats` — Immutable counters for the last completed query.
<a id="member-clear"></a>
- `clear(): void` — Discard the simplex, geometry binding and counters.

## See Also

[`createSimplexCache`](createSimplexCache.md) · [`SimplexCacheStats`](SimplexCacheStats.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/simplex-cache.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/simplex-cache.ts#L20)

<!-- END GENERATED -->
