[PhysJS Reference](../../index.md) / [Collision](index.md) / scanShapes

# scanShapes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:1153`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L1153)

**Usage**

```ts
scanShapes(world, shape, origin, displacement, options, emit?, maxFraction?)
```

> **Unverified:** no doc comment in source.

## Import

```ts
import { scanShapes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function scanShapes(world: World, shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options: CastOptions, emit?: (hit: ShapeCastHit) => number, maxFraction?: number): ShapeCastHit | undefined
```

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L1153`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L1153)

<!-- END GENERATED -->
