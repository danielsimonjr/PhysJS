[PhysJS Reference](../../index.md) / [Collision](index.md) / visitRayHits

# visitRayHits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:173`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/queries.ts#L173)

**Usage**

```ts
visitRayHits(world, origin, translation, visitor, filter)
```

Visit finite ray hits in collider order. Return -1 to ignore, 0 to stop, 1 to continue, or a positive fraction to shorten the remaining search. Fractions always refer to the full translation. Keep the scene fixed during the query.

## Import

```ts
import { visitRayHits } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function visitRayHits(world: World, origin: NumericInput, translation: NumericInput, visitor: (hit: RayCastHit) => number, filter?: RayOptions): CastVisit
```

## See Also

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L173`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/queries.ts#L173)

<!-- END GENERATED -->
