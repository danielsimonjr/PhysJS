[PhysJS Reference](../../index.md) / [Collision](index.md) / raycastBody

# raycastBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:308`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/body-queries.ts#L308)

**Usage**

```ts
raycastBody(world, body, origin, direction, maxDistance?, options?)
```

Cast a ray directly against a single body's enabled colliders at its current pose or a hypothetical `bodyPosition`/`bodyRotation`. Works on disabled bodies without touching the broadphase and evaluates in query-origin relative coordinates for large-coordinate accuracy.

## Import

```ts
import { raycastBody } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function raycastBody(world: World, body: BodyHandle, origin: NumericInput, direction: NumericInput, maxDistance?: number, options?: BodyRayOptions): SceneRayHit | undefined
```

## See Also

[`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`bodyPartCastOptions`](bodyPartCastOptions.md) · [`BodyPoseOverride`](BodyPoseOverride.md) · [`BodyProjectionOptions`](BodyProjectionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L308`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/body-queries.ts#L308)

<!-- END GENERATED -->
