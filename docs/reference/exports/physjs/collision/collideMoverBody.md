[PhysJS Reference](../../index.md) / [Collision](index.md) / collideMoverBody

# collideMoverBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:549`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/body-queries.ts#L549)

**Usage**

```ts
collideMoverBody(world, body, shape, origin, options?)
```

Gather contact planes for a finite mover directly against a single body's enabled colliders at its current pose or a hypothetical `bodyPosition`/`bodyRotation`. Matches `collideMover` plane conventions and supports optional `planeCapacity` truncation.

## Import

```ts
import { collideMoverBody } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function collideMoverBody(world: World, body: BodyHandle, shape: ShapeDescriptor, origin: NumericInput, options?: BodyMoverOptions): MoverPlane[]
```

## See Also

[`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`bodyPartCastOptions`](bodyPartCastOptions.md) · [`BodyPoseOverride`](BodyPoseOverride.md) · [`BodyProjectionOptions`](BodyProjectionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L549`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/body-queries.ts#L549)

<!-- END GENERATED -->
