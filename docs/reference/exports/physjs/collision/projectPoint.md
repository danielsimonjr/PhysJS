[PhysJS Reference](../../index.md) / [Collision](index.md) / projectPoint

# projectPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:940`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L940)

**Usage**

```ts
projectPoint(world, point, filter)
```

Closest point on the closed solid. Set solid:false to search the nearest surface.

## Import

```ts
import { projectPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function projectPoint(world: World, point: NumericInput, filter?: ProjectionOptions): PointProjection | undefined
```

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L940`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L940)

<!-- END GENERATED -->
