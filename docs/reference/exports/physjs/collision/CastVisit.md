[PhysJS Reference](../../index.md) / [Collision](index.md) / CastVisit

# CastVisit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:136`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/queries.ts#L136)

**Usage**

```ts
interface CastVisit
```

Callback counts and the final clipping fraction of a finite cast.

## Import

```ts
import type { CastVisit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CastVisit
```

## Public Members

<a id="member-visited"></a>
- `readonly visited: number` — Number of callbacks, including ignored hits.
<a id="member-accepted"></a>
- `readonly accepted: number` — Number of callbacks that did not return -1, including a terminating hit.
<a id="member-maxfraction"></a>
- `readonly maxFraction: number` — Remaining upper bound in original time, zero after explicit termination.
<a id="member-stopped"></a>
- `readonly stopped: boolean` — *Unverified: no doc comment*

## See Also

[`CastOptions`](CastOptions.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md) · [`MoverOptions`](MoverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L136`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/queries.ts#L136)

<!-- END GENERATED -->
