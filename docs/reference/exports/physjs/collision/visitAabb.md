[PhysJS Reference](../../index.md) / [Collision](index.md) / visitAabb

# visitAabb

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:844`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L844)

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

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L844`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L844)

<!-- END GENERATED -->
