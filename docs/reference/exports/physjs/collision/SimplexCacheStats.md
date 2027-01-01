[PhysJS Reference](../../index.md) / [Collision](index.md) / SimplexCacheStats

# SimplexCacheStats

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/simplex-cache.ts:6`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/simplex-cache.ts#L6)

**Usage**

```ts
interface SimplexCacheStats
```

Work performed by the last completed distance or time-of-impact query.

## Import

```ts
import type { SimplexCacheStats } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SimplexCacheStats
```

## Public Members

<a id="member-evaluations"></a>
- `readonly evaluations: number` — Number of distance evaluations, including all advancement samples.
<a id="member-warmstarts"></a>
- `readonly warmStarts: number` — Evaluations answered by reprojecting and verifying a saved simplex.
<a id="member-fallbacks"></a>
- `readonly fallbacks: number` — Saved simplices that failed verification and caused a fresh search.
<a id="member-iterations"></a>
- `readonly iterations: number` — Planar edge visits, spatial GJK passes and warm-start checks. Excludes EPA.
<a id="member-geometrychanged"></a>
- `readonly geometryChanged: boolean` — The ordered geometry changed since the previous completed query.

## See Also

[`createSimplexCache`](createSimplexCache.md) · [`SimplexCache`](SimplexCache.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/simplex-cache.ts#L6`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/simplex-cache.ts#L6)

<!-- END GENERATED -->
