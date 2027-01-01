[PhysJS Reference](../../index.md) / [Collision](index.md) / castBody

# castBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:231`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/body-queries.ts#L231)

**Usage**

```ts
castBody(world, body, displacement, options?)
```

Sweep every enabled collider attached to `body` along `displacement` (and optional rotation/trajectory) and return the earliest blocking hit against other bodies, along with `sourceCollider` identifying which attached collider struck first. Never mutates or wakes `body`.

## Import

```ts
import { castBody } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function castBody(world: World, body: BodyHandle, displacement: NumericInput, options?: BodyCastOptions): BodyCastHit | undefined
```

## See Also

[`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`bodyPartCastOptions`](bodyPartCastOptions.md) · [`BodyPoseOverride`](BodyPoseOverride.md) · [`BodyProjectionOptions`](BodyProjectionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L231`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/body-queries.ts#L231)

<!-- END GENERATED -->
