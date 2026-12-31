[PhysJS Reference](../../index.md) / [Collision](index.md) / visitShapeHits

# visitShapeHits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:729`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/queries.ts#L729)

**Usage**

```ts
visitShapeHits(world, shape, origin, displacement, visitor, options)
```

Visit each collider's first swept hit, in collider order. The callback has the same clipping rules as visitRayHits, including for non-linear motion. Keep the scene fixed during the query.

## Import

```ts
import { visitShapeHits } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function visitShapeHits(world: World, shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, visitor: (hit: ShapeCastHit) => number, options?: CastOptions): CastVisit
```

## See Also

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L729`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/queries.ts#L729)

<!-- END GENERATED -->
