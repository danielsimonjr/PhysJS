[PhysJS Reference](../../index.md) / [Collision](index.md) / visitOverlaps

# visitOverlaps

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:510`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L510)

**Usage**

```ts
visitOverlaps(world, shape, position, visitor, rotation, filter)
```

Visit exact shape overlaps in collider order until the visitor returns false.

## Import

```ts
import { visitOverlaps } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function visitOverlaps(world: World, shape: ShapeDescriptor, position: NumericInput, visitor: OverlapVisitor, rotation?: NumericInput, filter?: QueryFilter): OverlapVisit
```

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L510`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L510)

<!-- END GENERATED -->
