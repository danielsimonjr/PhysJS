[PhysJS Reference](../../index.md) / [Collision](index.md) / ShapeImpact

# ShapeImpact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:99`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L99)

**Usage**

```ts
interface ShapeImpact
```

Distance data and time fraction at the first impact.

## Import

```ts
import type { ShapeImpact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShapeImpact
```

## Public Members

<a id="member-fraction"></a>
- `readonly fraction: number` — Fraction of the full supplied motion at the first hit.
<a id="member-initialoverlap"></a>
- `readonly initialOverlap: boolean` — True for initial penetration beyond collision tolerance, independent of target distance.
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

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L99`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/shape-pair.ts#L99)

<!-- END GENERATED -->
