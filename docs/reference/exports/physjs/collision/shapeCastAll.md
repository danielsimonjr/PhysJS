[PhysJS Reference](../../index.md) / [Collision](index.md) / shapeCastAll

# shapeCastAll

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:709`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/queries.ts#L709)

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

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L709`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/queries.ts#L709)

<!-- END GENERATED -->
