[PhysJS Reference](../../index.md) / [Collision](index.md) / visitPointHits

# visitPointHits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:541`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/queries.ts#L541)

**Usage**

```ts
visitPointHits(world, point, visitor, filter)
```

Visit colliders containing a point, including boundaries, until the visitor returns false.

## Import

```ts
import { visitPointHits } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function visitPointHits(world: World, point: NumericInput, visitor: OverlapVisitor, filter?: QueryFilter): OverlapVisit
```

## See Also

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L541`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/queries.ts#L541)

<!-- END GENERATED -->
