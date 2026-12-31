[PhysJS Reference](../../index.md) / [Collision](index.md) / raycast

# raycast

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:104`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/queries.ts#L104)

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

## TypeScript Signatures

```ts
function raycast(world: World, origin: NumericInput, direction: NumericInput, maxDistance?: number, filter?: RayOptions): SceneRayHit | undefined
```

## See Also

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L104`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/queries.ts#L104)

<!-- END GENERATED -->
