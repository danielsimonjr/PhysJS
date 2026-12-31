[PhysJS Reference](../../index.md) / [Collision](index.md) / projectPointAndGetFeature

# projectPointAndGetFeature

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:609`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/queries.ts#L609)

**Usage**

```ts
projectPointAndGetFeature(world, point, filter)
```

Nearest boundary by absolute distance, with outward normal and signed depth.

## Import

```ts
import { projectPointAndGetFeature } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function projectPointAndGetFeature(world: World, point: NumericInput, filter?: QueryFilter): FeatureProjection | undefined
```

## See Also

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L609`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/queries.ts#L609)

<!-- END GENERATED -->
