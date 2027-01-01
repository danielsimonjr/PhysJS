[PhysJS Reference](../../index.md) / [Collision](index.md) / collideMover

# collideMover

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:791`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L791)

**Usage**

```ts
collideMover(world, shape, origin, options?)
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
- Source [`functions/src/collision/queries.ts#L791`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L791)

<!-- END GENERATED -->
