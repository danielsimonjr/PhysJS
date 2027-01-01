[PhysJS Reference](../../index.md) / [Collision](index.md) / overlap

# overlap

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:498`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/queries.ts#L498)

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

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L498`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/queries.ts#L498)

<!-- END GENERATED -->
