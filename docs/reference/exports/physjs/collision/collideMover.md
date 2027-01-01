[PhysJS Reference](../../index.md) / [Collision](index.md) / collideMover

# collideMover

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:769`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/queries.ts#L769)

**Usage**

```ts
collideMover(world, shape, origin, options)
```

Gather current contact planes for a finite mover, sorted by collider handle. The returned offsets constrain translations from the given origin. As with overlap(), this query includes sensors unless excluded.

## Import

```ts
import { collideMover } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function collideMover(world: World, shape: ShapeDescriptor, origin: NumericInput, options?: MoverOptions): MoverPlane[]
```

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L769`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/queries.ts#L769)

<!-- END GENERATED -->
