[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxRayHit

# BoxRayHit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/box-scene.ts:64`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/box-scene.ts#L64)

**Usage**

```ts
type BoxRayHit
```

Fraction of maxDistance when the ray has a finite extent.

## Import

```ts
import type { BoxRayHit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type BoxRayHit = SceneRayHit & BoxHitIdentity & { readonly fraction?: number };
```

## See Also

[`BoxCastOptions`](BoxCastOptions.md) · [`BoxHitIdentity`](BoxHitIdentity.md) · [`BoxOverlapHit`](BoxOverlapHit.md) · [`BoxQueryBindings`](BoxQueryBindings.md) · [`BoxQueryIndex`](BoxQueryIndex.md) · [`BoxRayOptions`](BoxRayOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-scene.ts#L64`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/box-scene.ts#L64)

<!-- END GENERATED -->
