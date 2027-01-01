[PhysJS Reference](../../index.md) / [Collision](index.md) / projectPointOnShape

# projectPointOnShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:161`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/shape-pair.ts#L161)

**Usage**

```ts
projectPointOnShape(target, point)
```

Project onto a placed shape boundary without a world. Point and normal results use world xyz even for planar shapes, like scene projections.

## Import

```ts
import { projectPointOnShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function projectPointOnShape(target: ShapePose, point: NumericInput): SurfaceProjection
```

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`sampleShapeMotion`](sampleShapeMotion.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L161`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/shape-pair.ts#L161)

<!-- END GENERATED -->
