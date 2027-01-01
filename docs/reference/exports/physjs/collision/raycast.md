[PhysJS Reference](../../index.md) / [Collision](index.md) / raycast

# raycast

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:154`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L154)

**Usage**

```ts
raycast(world, origin, direction, maxDistance, filter)
```

The nearest collider hit by the ray from `origin` along `direction`, within `maxDistance` metres, or `undefined`. A ray starting inside a collider hits it at distance 0 with the normal `-direction` by default. Use `solid:false` to find the exit with a normal facing the ray origin.

## Import

```ts
import { raycast } from '@danielsimonjr/physjs';
```

## Details

- ```ts raycast(world, [0, 10, 0], [0, -1, 0]); // { collider, body, distance: 8.5, point, normal: [0, 1, 0] } ```

### TypeScript signatures

```ts
function raycast(world: World, origin: NumericInput, direction: NumericInput, maxDistance?: number, filter?: RayOptions): SceneRayHit | undefined
```

## See Also

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L154`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L154)

<!-- END GENERATED -->
