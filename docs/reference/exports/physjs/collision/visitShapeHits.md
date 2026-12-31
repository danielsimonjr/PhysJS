[PhysJS Reference](../../index.md) / [Collision](index.md) / visitShapeHits

# visitShapeHits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:729`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/queries.ts#L729)

**Usage**

```ts
visitShapeHits(world, shape, origin, displacement, visitor, options)
```

Visit each collider's first swept hit, in collider order. The callback has the same clipping rules as visitRayHits, including for non-linear motion. Keep the scene fixed during the query.

## Import

```ts
import { visitShapeHits } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function visitShapeHits(world: World, shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, visitor: (hit: ShapeCastHit) => number, options?: CastOptions): CastVisit
```

## See Also

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L729`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/queries.ts#L729)

<!-- END GENERATED -->
