[PhysJS Reference](../../index.md) / [Collision](index.md) / projectPointOnBody

# projectPointOnBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:469`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/body-queries.ts#L469)

**Usage**

```ts
projectPointOnBody(world, body, point, options)
```

Project a world `point` directly onto a single body's enabled colliders at its current pose or a hypothetical `bodyPosition`/`bodyRotation`. Set `solid: false` for the nearest boundary and local feature even when inside a solid.

## Import

```ts
import { projectPointOnBody } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function projectPointOnBody(world: World, body: BodyHandle, point: NumericInput, options: BodyProjectionOptions & { readonly solid: false; }): FeatureProjection | undefined
function projectPointOnBody(world: World, body: BodyHandle, point: NumericInput, options?: BodyProjectionOptions): PointProjection | undefined
```

## See Also

[`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`bodyPartCastOptions`](bodyPartCastOptions.md) · [`BodyPoseOverride`](BodyPoseOverride.md) · [`BodyProjectionOptions`](BodyProjectionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L469`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/body-queries.ts#L469)

<!-- END GENERATED -->
