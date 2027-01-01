[PhysJS Reference](../../index.md) / [Collision](index.md) / ShapeContact

# ShapeContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:232`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/shape-pair.ts#L232)

**Usage**

```ts
interface ShapeContact
```

Both witnesses in their own shape frames as well as the shared world frame.

## Import

```ts
import type { ShapeContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShapeContact
```

## Public Members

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

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L232`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/shape-pair.ts#L232)

<!-- END GENERATED -->
