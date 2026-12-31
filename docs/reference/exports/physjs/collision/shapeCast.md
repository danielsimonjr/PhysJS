[PhysJS Reference](../../index.md) / [Collision](index.md) / shapeCast

# shapeCast

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:698`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/queries.ts#L698)

**Usage**

```ts
shapeCast(world, shape, origin, displacement, options)
```

Conservative advancement using the current separating plane as a lower bound on travel.

## Import

```ts
import { shapeCast } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function shapeCast(world: World, shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: CastOptions): ShapeCastHit | undefined
```

## See Also

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L698`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/queries.ts#L698)

<!-- END GENERATED -->
