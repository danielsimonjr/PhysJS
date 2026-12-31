[PhysJS Reference](../../index.md) / [Collision](index.md) / PairCastHit

# PairCastHit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:287`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/shape-pair.ts#L287)

**Usage**

```ts
interface PairCastHit
```

World contact and the two local surface points and outward normals at impact.

## Import

```ts
import type { PairCastHit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PairCastHit
```

## Public Members

<a id="member-timeofimpact"></a>
- `readonly timeOfImpact: number` — *Unverified: no doc comment*
<a id="member-initialoverlap"></a>
- `readonly initialOverlap: boolean` — *Unverified: no doc comment*
<a id="member-localpointa"></a>
- `readonly localPointA: number[]` — *Unverified: no doc comment*
<a id="member-localpointb"></a>
- `readonly localPointB: number[]` — *Unverified: no doc comment*
<a id="member-localnormala"></a>
- `readonly localNormalA: number[]` — *Unverified: no doc comment*
<a id="member-localnormalb"></a>
- `readonly localNormalB: number[]` — *Unverified: no doc comment*
<a id="member-distance"></a>
- `readonly distance: number` — Unsigned distance in metres, zero on contact or penetration.
<a id="member-separation"></a>
- `readonly separation: number` — Signed gap in metres. A negative value gives the penetration depth with reversed sign.
<a id="member-normal"></a>
- `readonly normal: number[]` — World-space unit normal from A toward B.
<a id="member-pointa"></a>
- `readonly pointA: number[]` — A witness on A, in world coordinates.
<a id="member-pointb"></a>
- `readonly pointB: number[]` — A witness on B, in world coordinates.

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md) · [`sampleShapeMotion`](sampleShapeMotion.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L287`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/shape-pair.ts#L287)

<!-- END GENERATED -->
