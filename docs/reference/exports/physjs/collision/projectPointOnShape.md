[PhysJS Reference](../../index.md) / [Collision](index.md) / projectPointOnShape

# projectPointOnShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:161`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/shape-pair.ts#L161)

**Usage**

```ts
projectPointOnShape(target, point)
```

Project onto a placed shape boundary without a world. Point and normal results use world xyz even for planar shapes, like scene projections.

## Import

```ts
import { projectPointOnShape } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function projectPointOnShape(target: ShapePose, point: NumericInput): SurfaceProjection
```

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`sampleShapeMotion`](sampleShapeMotion.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L161`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/shape-pair.ts#L161)

<!-- END GENERATED -->
