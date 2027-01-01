[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxQueryBindings

# BoxQueryBindings

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-scene.ts:37`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-scene.ts#L37)

**Usage**

```ts
interface BoxQueryBindings
```

The query bindings from the same decoded snapshot, replay result or retained frame.

## Import

```ts
import type { BoxQueryBindings } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxQueryBindings
```

## Public Members

<a id="member-shapefilters"></a>
- `readonly shapeFilters: ReadonlyMap<ColliderHandle, BoxShapeFilter>` — *Unverified: no doc comment*
<a id="member-surfaces"></a>
- `readonly surfaces: ReadonlyMap<ColliderHandle, BoxSurface>` — *Unverified: no doc comment*
<a id="member-bodyframes"></a>
- `readonly bodyFrames?: ReadonlyMap<BodyHandle, BoxBodyFrame>` — Centre and principal axes relative to Box origins. Used by bodyAt.

## See Also

[`BoxCastOptions`](BoxCastOptions.md) · [`BoxHitIdentity`](BoxHitIdentity.md) · [`BoxOverlapHit`](BoxOverlapHit.md) · [`BoxQueryIndex`](BoxQueryIndex.md) · [`BoxRayHit`](BoxRayHit.md) · [`BoxRayOptions`](BoxRayOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-scene.ts#L37`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-scene.ts#L37)

<!-- END GENERATED -->
