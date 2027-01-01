[PhysJS Reference](../../index.md) / [Collision](index.md) / resolveBodyPose

# resolveBodyPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:133`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/body-queries.ts#L133)

**Usage**

```ts
resolveBodyPose(world, body, position?, rotation?, frame?, shift?)
```

Resolve the solver-frame pose of `body` (optionally shifted by `-shift` before applying mass-frame offsets to preserve precision at large world coordinates).

## Import

```ts
import { resolveBodyPose } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function resolveBodyPose(world: World, body: BodyHandle, position?: NumericInput, rotation?: NumericInput, frame?: BodyQueryFrame, shift?: Vec): Pose
```

## See Also

[`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`bodyPartCastOptions`](bodyPartCastOptions.md) · [`BodyPoseOverride`](BodyPoseOverride.md) · [`BodyProjectionOptions`](BodyProjectionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L133`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/body-queries.ts#L133)

<!-- END GENERATED -->
