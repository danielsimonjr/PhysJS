[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxQueryBindings

# BoxQueryBindings

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-scene.ts:37`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/box-scene.ts#L37)

**Usage**

```ts
interface BoxQueryBindings
```

The query bindings from the same decoded snapshot, replay result or retained frame.

## Import

```ts
import type { BoxQueryBindings } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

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
- Source [`functions/src/box-scene.ts#L37`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/box-scene.ts#L37)

<!-- END GENERATED -->
