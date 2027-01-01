[PhysJS Reference](../../index.md) / [Collision](index.md) / shapeCastAll

# shapeCastAll

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:1098`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L1098)

**Usage**

```ts
shapeCastAll(world, shape, origin, displacement, options)
```

First hit per collider, sorted by time fraction then collider handle.

## Import

```ts
import { shapeCastAll } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function shapeCastAll(world: World, shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: CastOptions): ShapeCastHit[]
```

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L1098`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L1098)

<!-- END GENERATED -->
