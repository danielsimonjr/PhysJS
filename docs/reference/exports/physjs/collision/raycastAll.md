[PhysJS Reference](../../index.md) / [Collision](index.md) / raycastAll

# raycastAll

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:239`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L239)

**Usage**

```ts
raycastAll(world, origin, direction, maxDistance, filter)
```

All ray intersections sorted by distance then collider handle.

## Import

```ts
import { raycastAll } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function raycastAll(world: World, origin: NumericInput, direction: NumericInput, maxDistance?: number, filter?: RayOptions): SceneRayHit[]
```

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L239`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L239)

<!-- END GENERATED -->
