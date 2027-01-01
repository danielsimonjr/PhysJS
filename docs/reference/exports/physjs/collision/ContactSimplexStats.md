[PhysJS Reference](../../index.md) / [Collision](index.md) / ContactSimplexStats

# ContactSimplexStats

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/contact-simplex.ts:15`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/contact-simplex.ts#L15)

**Usage**

```ts
interface ContactSimplexStats
```

Work measured in the last scene pass, continuous step or recording replay.

## Import

```ts
import type { ContactSimplexStats } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ContactSimplexStats
```

## Public Members

<a id="member-evaluations"></a>
- `readonly evaluations: number` — Eligible core distance evaluations, including threshold rechecks.
<a id="member-iterations"></a>
- `readonly iterations: number` — Planar edges, spatial GJK passes and seed checks. Excludes EPA.
<a id="member-warmstarts"></a>
- `readonly warmStarts: number` — Verified hints that provided the final answer.
<a id="member-fallbacks"></a>
- `readonly fallbacks: number` — Hints rejected for geometric, contact threshold or patch-ordering reasons.
<a id="member-entries"></a>
- `readonly entries: number` — Number of retained collider pairs after any invalidations.

## See Also

[`ContactSimplexCache`](ContactSimplexCache.md) · [`createContactSimplexCache`](createContactSimplexCache.md) · [`getContactSimplexStats`](getContactSimplexStats.md) · [`isContactSimplexCachingEnabled`](isContactSimplexCachingEnabled.md) · [`setContactSimplexCaching`](setContactSimplexCaching.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/contact-simplex.ts#L15`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/contact-simplex.ts#L15)

<!-- END GENERATED -->
