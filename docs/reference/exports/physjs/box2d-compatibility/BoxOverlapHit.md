[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxOverlapHit

# BoxOverlapHit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-scene.ts:60`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/box-scene.ts#L60)

**Usage**

```ts
interface BoxOverlapHit
```

For grouped overlaps the first matching collider represents the whole shape.

## Import

```ts
import type { BoxOverlapHit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxOverlapHit
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-collider"></a>
- `readonly collider: ColliderHandle` — *Unverified: no doc comment*
<a id="member-shapeid"></a>
- `readonly shapeId?: bigint` — Full native ID including generation. Omitted for an unbound local collider.
<a id="member-usermaterialid"></a>
- `readonly userMaterialId?: bigint` — Unsigned application ID on the selected material, including zero.
<a id="member-materialindex"></a>
- `readonly materialIndex?: number` — Material slot on a bound Box3D shape.
<a id="member-triangleindex"></a>
- `readonly triangleIndex?: number` — Present for a Box3D mesh or height field. Holes consume two face IDs each.
<a id="member-childindex"></a>
- `readonly childIndex?: number` — Present for a Box3D compound, including its first child at index zero.

## See Also

[`BoxCastOptions`](BoxCastOptions.md) · [`BoxHitIdentity`](BoxHitIdentity.md) · [`BoxQueryBindings`](BoxQueryBindings.md) · [`BoxQueryIndex`](BoxQueryIndex.md) · [`BoxRayHit`](BoxRayHit.md) · [`BoxRayOptions`](BoxRayOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-scene.ts#L60`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/box-scene.ts#L60)

<!-- END GENERATED -->
