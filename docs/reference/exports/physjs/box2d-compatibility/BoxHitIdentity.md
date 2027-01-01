[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxHitIdentity

# BoxHitIdentity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-scene.ts:45`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-scene.ts#L45)

**Usage**

```ts
interface BoxHitIdentity
```

Identifiers of the PhysJS collider and its corresponding native shape part.

## Import

```ts
import type { BoxHitIdentity } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxHitIdentity
```

## Public Members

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

[`BoxCastOptions`](BoxCastOptions.md) · [`BoxOverlapHit`](BoxOverlapHit.md) · [`BoxQueryBindings`](BoxQueryBindings.md) · [`BoxQueryIndex`](BoxQueryIndex.md) · [`BoxRayHit`](BoxRayHit.md) · [`BoxRayOptions`](BoxRayOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-scene.ts#L45`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/box-scene.ts#L45)

<!-- END GENERATED -->
