[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / firstBoxHits

# firstBoxHits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-scene.ts:95`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/box-scene.ts#L95)

**Usage**

```ts
firstBoxHits(hits)
```

Preserve hit order, retaining each independent unbound collider and one hit per Box shape.

## Import

```ts
import { firstBoxHits } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function firstBoxHits<T extends BoxHitIdentity>(hits: readonly T[]): T[]
```

## See Also

[`BoxCastOptions`](BoxCastOptions.md) · [`BoxHitIdentity`](BoxHitIdentity.md) · [`BoxOverlapHit`](BoxOverlapHit.md) · [`BoxQueryBindings`](BoxQueryBindings.md) · [`BoxQueryIndex`](BoxQueryIndex.md) · [`BoxRayHit`](BoxRayHit.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-scene.ts#L95`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/box-scene.ts#L95)

<!-- END GENERATED -->
