[PhysJS Reference](../../index.md) / [Collision](index.md) / collideMover

# collideMover

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:492`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L492)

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

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`FeatureProjection`](FeatureProjection.md) · [`MoverOptions`](MoverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L492`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L492)

<!-- END GENERATED -->
