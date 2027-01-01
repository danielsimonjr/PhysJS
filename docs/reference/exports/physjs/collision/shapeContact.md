[PhysJS Reference](../../index.md) / [Collision](index.md) / shapeContact

# shapeContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:251`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shape-pair.ts#L251)

**Usage**

```ts
shapeContact(a, b, prediction, options)
```

Return the closest contact within prediction metres, including penetrating pairs. Both shapes may come directly from getColliderPose.

## Import

```ts
import { shapeContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function shapeContact(a: ShapePose, b: ShapePose, prediction?: number, options?: ShapeDistanceOptions): ShapeContact | undefined
```

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L251`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shape-pair.ts#L251)

<!-- END GENERATED -->
