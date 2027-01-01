[PhysJS Reference](../../index.md) / [Collision](index.md) / ShapeRayHit

# ShapeRayHit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:126`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/shape-pair.ts#L126)

**Usage**

```ts
interface ShapeRayHit
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShapeRayHit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShapeRayHit
```

## Public Members

<a id="member-timeofimpact"></a>
- `readonly timeOfImpact: number` — Parameter t of origin + direction * t.
<a id="member-distance"></a>
- `readonly distance: number` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: readonly [number, number, number]` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: readonly [number, number, number]` — *Unverified: no doc comment*
<a id="member-feature"></a>
- `readonly feature?: ShapeFeature` — *Unverified: no doc comment*
<a id="member-localpoint"></a>
- `readonly localPoint?: readonly [number, number, number]` — *Unverified: no doc comment*

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L126`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/shape-pair.ts#L126)

<!-- END GENERATED -->
