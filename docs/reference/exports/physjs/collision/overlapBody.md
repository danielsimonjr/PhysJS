[PhysJS Reference](../../index.md) / [Collision](index.md) / overlapBody

# overlapBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:535`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/queries.ts#L535)

**Usage**

```ts
overlapBody(world, body, options)
```

Colliders overlapping any enabled collider attached to `body`, tested at its current pose or an optional hypothetical `position` / `rotation`, in handle order. Never mutates or wakes `body` and always excludes `body`'s own shapes.

## Import

```ts
import { overlapBody } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function overlapBody(world: World, body: BodyHandle, options?: BodyOverlapOptions): ColliderHandle[]
```

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L535`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/queries.ts#L535)

<!-- END GENERATED -->
