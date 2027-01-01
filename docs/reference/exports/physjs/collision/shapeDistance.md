[PhysJS Reference](../../index.md) / [Collision](index.md) / shapeDistance

# shapeDistance

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:206`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shape-pair.ts#L206)

**Usage**

```ts
shapeDistance(a, b, options)
```

Distance and witnesses without constructing a world. Set useRadii to false to measure the cores, e.g. a capsule's centre segment.

## Import

```ts
import { shapeDistance } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function shapeDistance(a: ShapePose, b: ShapePose, options?: ShapeDistanceOptions): ShapeDistance
```

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L206`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shape-pair.ts#L206)

<!-- END GENERATED -->
