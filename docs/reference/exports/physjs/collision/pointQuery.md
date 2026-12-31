[PhysJS Reference](../../index.md) / [Collision](index.md) / pointQuery

# pointQuery

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:532`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/collision/queries.ts#L532)

**Usage**

```ts
pointQuery(world, point, filter)
```

Colliders containing `point` (boundary included), in handle order.

## Import

```ts
import { pointQuery } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function pointQuery(world: World, point: NumericInput, filter?: QueryFilter): ColliderHandle[]
```

## See Also

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L532`](https://github.com/danielsimonjr/PhysJS/blob/main/functions/src/collision/queries.ts#L532)

<!-- END GENERATED -->
