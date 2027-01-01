[PhysJS Reference](../../index.md) / [Collision](index.md) / bodyPartCastOptions

# bodyPartCastOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:194`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/body-queries.ts#L194)

**Usage**

```ts
bodyPartCastOptions(world, body, parent, collider, options)
```

Build per-part cast options for sweeping one collider of a body.

## Import

```ts
import { bodyPartCastOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function bodyPartCastOptions(world: World, body: BodyHandle, parent: Pose, collider: ColliderRecord, options: BodyCastOptions): { readonly origin: number[]; readonly castOptions: CastOptions; }
```

## See Also

[`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`BodyPoseOverride`](BodyPoseOverride.md) · [`BodyProjectionOptions`](BodyProjectionOptions.md) · [`BodyQueryFrame`](BodyQueryFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L194`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/body-queries.ts#L194)

<!-- END GENERATED -->
