[PhysJS Reference](../../index.md) / [Collision](index.md) / overlap

# overlap

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:520`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L520)

**Usage**

```ts
overlap(world, shape, position, rotation?, filter?)
```

Colliders that overlap or touch `shape` placed at `position` with `rotation` (a `[w, x, y, z]` quaternion, normalized), in handle order.

## Import

```ts
import { overlap } from '@danielsimonjr/physjs';
```

## Details

- ```ts overlap(world, { type: 'sphere', radius: 1 }, [0, 0, 0]); // [handles...] ```

### TypeScript signatures

```ts
function overlap(world: World, shape: ShapeDescriptor, position: NumericInput, rotation?: NumericInput, filter?: QueryFilter): ColliderHandle[]
```

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L520`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/queries.ts#L520)

<!-- END GENERATED -->
