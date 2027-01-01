[PhysJS Reference](../../index.md) / [Collision](index.md) / shapeCastBody

# shapeCastBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:377`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/body-queries.ts#L377)

**Usage**

```ts
shapeCastBody(world, body, shape, origin, displacement, options?)
```

Cast a probe `shape` directly against a single body's enabled colliders at its current pose or a hypothetical `bodyPosition`/`bodyRotation`. Works on disabled bodies without scanning the rest of the scene.

## Import

```ts
import { shapeCastBody } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function shapeCastBody(world: World, body: BodyHandle, shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: BodyShapeCastOptions): ShapeCastHit | undefined
```

## See Also

[`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`bodyPartCastOptions`](bodyPartCastOptions.md) · [`BodyPoseOverride`](BodyPoseOverride.md) · [`BodyProjectionOptions`](BodyProjectionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L377`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/body-queries.ts#L377)

<!-- END GENERATED -->
