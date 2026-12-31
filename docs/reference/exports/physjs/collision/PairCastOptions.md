[PhysJS Reference](../../index.md) / [Collision](index.md) / PairCastOptions

# PairCastOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:275`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L275)

**Usage**

```ts
interface PairCastOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { PairCastOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PairCastOptions
```

## Public Members

<a id="member-maxtimeofimpact"></a>
- `readonly maxTimeOfImpact?: number` — End of the closed search interval in seconds. Defaults to one.
<a id="member-convention"></a>
- `readonly convention?: "rapier" | "surface"` — Control stationary casts and local witness lengths in initial ball overlaps. Default surface preserves geometric witnesses and unit normals.
<a id="member-cache"></a>
- `readonly cache?: SimplexCache` — Reuse a separating simplex across samples and successive queries.
<a id="member-targetdistance"></a>
- `readonly targetDistance?: number` — Desired non-negative gap at first approach, metres. Defaults to zero.
<a id="member-stopatpenetration"></a>
- `readonly stopAtPenetration?: boolean` — Return an initial touch or penetration even when stationary or separating. Default true.

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`projectPointOnShape`](projectPointOnShape.md) · [`sampleShapeMotion`](sampleShapeMotion.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L275`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L275)

<!-- END GENERATED -->
