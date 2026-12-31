[PhysJS Reference](../../index.md) / [Collision](index.md) / visitAabb

# visitAabb

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:567`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/queries.ts#L567)

**Usage**

```ts
visitAabb(world, min, max, visitor, filter)
```

Visit broadphase matches in collider order until the visitor returns false.

## Import

```ts
import { visitAabb } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function visitAabb(world: World, min: NumericInput, max: NumericInput, visitor: OverlapVisitor, filter?: QueryFilter): OverlapVisit
```

## See Also

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L567`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/queries.ts#L567)

<!-- END GENERATED -->
