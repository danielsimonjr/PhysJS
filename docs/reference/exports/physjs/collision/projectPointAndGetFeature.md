[PhysJS Reference](../../index.md) / [Collision](index.md) / projectPointAndGetFeature

# projectPointAndGetFeature

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:901`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L901)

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

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L901`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L901)

<!-- END GENERATED -->
