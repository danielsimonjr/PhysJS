[PhysJS Reference](../../index.md) / [Collision](index.md) / castBodyAll

# castBodyAll

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:276`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/body-queries.ts#L276)

**Usage**

```ts
castBodyAll(world, body, displacement, options)
```

Sweep every enabled collider attached to `body` and return all obstacle hits sorted by time `fraction`, then obstacle `collider`, then `sourceCollider`.

## Import

```ts
import { castBodyAll } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function castBodyAll(world: World, body: BodyHandle, displacement: NumericInput, options?: BodyCastOptions): BodyCastHit[]
```

## See Also

[`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`bodyPartCastOptions`](bodyPartCastOptions.md) · [`BodyPoseOverride`](BodyPoseOverride.md) · [`BodyProjectionOptions`](BodyProjectionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L276`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/body-queries.ts#L276)

<!-- END GENERATED -->
