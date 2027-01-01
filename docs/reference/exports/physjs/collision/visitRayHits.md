[PhysJS Reference](../../index.md) / [Collision](index.md) / visitRayHits

# visitRayHits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:297`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L297)

**Usage**

```ts
visitRayHits(world, origin, translation, visitor, filter)
```

Visit finite ray hits in collider order. Return -1 to ignore, 0 to stop, 1 to continue, or a positive fraction to shorten the remaining search. Fractions always refer to the full translation. Keep the scene fixed during the query.

## Import

```ts
import { visitRayHits } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function visitRayHits(world: World, origin: NumericInput, translation: NumericInput, visitor: (hit: RayCastHit) => number, filter?: RayOptions): CastVisit
```

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L297`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L297)

<!-- END GENERATED -->
