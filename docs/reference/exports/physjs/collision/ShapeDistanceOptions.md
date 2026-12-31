[PhysJS Reference](../../index.md) / [Collision](index.md) / ShapeDistanceOptions

# ShapeDistanceOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:77`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/shape-pair.ts#L77)

**Usage**

```ts
interface ShapeDistanceOptions
```

Options for a convex pair distance query.

## Import

```ts
import type { ShapeDistanceOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShapeDistanceOptions
```

## Public Members

<a id="member-useradii"></a>
- `readonly useRadii?: boolean` — Include both sweep radii (default), or measure the underlying cores.
<a id="member-cache"></a>
- `readonly cache?: SimplexCache` — Reuse a separating simplex across successive queries.

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L77`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/shape-pair.ts#L77)

<!-- END GENERATED -->
