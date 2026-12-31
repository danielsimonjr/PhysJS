[PhysJS Reference](../../index.md) / [Collision](index.md) / ImpactOptions

# ImpactOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:85`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/shape-pair.ts#L85)

**Usage**

```ts
interface ImpactOptions
```

Bounds and tolerances for a search for first contact.

## Import

```ts
import type { ImpactOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ImpactOptions
```

## Public Members

<a id="member-stopatpenetration"></a>
- `readonly stopAtPenetration?: boolean` — Return an initial touch or penetration even when stationary or separating. Default true.
<a id="member-cache"></a>
- `readonly cache?: SimplexCache` — Reuse a separating simplex across samples and successive queries.
<a id="member-maxfraction"></a>
- `readonly maxFraction?: number` — End of the search interval in [0,1]. Defaults to one.
<a id="member-targetdistance"></a>
- `readonly targetDistance?: number` — Desired non-negative gap at first approach, metres. Defaults to zero.
<a id="member-linearslop"></a>
- `readonly linearSlop?: number` — Box-style core clearance in metres, typically 0.005. Exclusive with targetDistance.

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md) · [`sampleShapeMotion`](sampleShapeMotion.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L85`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/shape-pair.ts#L85)

<!-- END GENERATED -->
