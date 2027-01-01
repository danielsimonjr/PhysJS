[PhysJS Reference](../../index.md) / [Collision](index.md) / castRayOnShape

# castRayOnShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:133`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shape-pair.ts#L133)

**Usage**

```ts
castRayOnShape(target, origin, direction, maxTimeOfImpact, options)
```

Intersect an independently placed shape without creating a world. Direction can be a velocity or displacement. The limit bounds the ray parameter.

## Import

```ts
import { castRayOnShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function castRayOnShape(target: ShapePose, origin: NumericInput, direction: NumericInput, maxTimeOfImpact?: number, options?: SurfaceRayOptions): ShapeRayHit | undefined
```

## See Also

[`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md) · [`sampleShapeMotion`](sampleShapeMotion.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L133`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shape-pair.ts#L133)

<!-- END GENERATED -->
