[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxQuery

# BoxQuery

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-queries.ts:59`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/box-queries.ts#L59)

**Usage**

```ts
interface BoxQuery
```

Recorded spatial query and its position in the replay sequence.

## Import

```ts
import type { BoxQuery } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxQuery
```

## Public Members

<a id="member-kind"></a>
- `kind: "castMover" | "castRay" | "castRayClosest" | "castShape" | "collideMover" | "overlapAabb" | "overlapShape"` — *Unverified: no doc comment*
<a id="member-afterframe"></a>
- `afterFrame: number` — Number of completed native steps before this command, independent of history eviction.
<a id="member-tag"></a>
- `tag?: BoxQueryTag` — *Unverified: no doc comment*
<a id="member-origin"></a>
- `origin: number[]` — *Unverified: no doc comment*
<a id="member-groups"></a>
- `groups: InteractionGroups` — Conservative 32-bit projection for PhysJS candidates.
<a id="member-filter"></a>
- `filter: BoxQueryFilter` — Original native query category and mask.
<a id="member-bounds"></a>
- `bounds?: { min: number[]; max: number[]; }` — *Unverified: no doc comment*
<a id="member-translation"></a>
- `translation?: number[]` — *Unverified: no doc comment*
<a id="member-proxy"></a>
- `proxy?: { points: number[][]; radius: number; }` — *Unverified: no doc comment*
<a id="member-native"></a>
- `native: NativeResult` — *Unverified: no doc comment*
<a id="member-evaluated"></a>
- `evaluated: { hits: EvaluatedHit[]; fraction?: number; }` — *Unverified: no doc comment*

## See Also

[`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md) · [`BoxBodyEvent`](BoxBodyEvent.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-queries.ts#L59`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/box-queries.ts#L59)

<!-- END GENERATED -->
