[PhysJS Reference](../../index.md) / [Collision](index.md) / overlap

# overlap

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:309`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/queries.ts#L309)

**Usage**

```ts
overlap(world, shape, position, rotation, filter)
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

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L309`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/queries.ts#L309)

<!-- END GENERATED -->
