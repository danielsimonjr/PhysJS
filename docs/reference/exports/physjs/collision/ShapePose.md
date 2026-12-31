[PhysJS Reference](../../index.md) / [Collision](index.md) / ShapePose

# ShapePose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/shape-pair.ts#L38)

**Usage**

```ts
interface ShapePose
```

Geometry and placement of a shape for a pair query.

## Import

```ts
import type { ShapePose } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShapePose
```

## Public Members

<a id="member-shape"></a>
- `readonly shape: ShapeDescriptor` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position?: NumericInput` — World position, metres. Defaults to the origin.
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — [angle] in 2D or a wxyz quaternion in 3D. Defaults to identity.

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/shape-pair.ts#L38)

<!-- END GENERATED -->
