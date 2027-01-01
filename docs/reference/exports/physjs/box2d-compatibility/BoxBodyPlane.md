[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxBodyPlane

# BoxBodyPlane

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-body-query.ts:72`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-body-query.ts#L72)

**Usage**

```ts
interface BoxBodyPlane
```

A mover plane and the obstacle's core point relative to the mover origin.

## Import

```ts
import type { BoxBodyPlane } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxBodyPlane
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: readonly [number, number, number]` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: readonly [number, number, number]` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset: number` — *Unverified: no doc comment*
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

[`BoxBodyCastOptions`](BoxBodyCastOptions.md) · [`BoxBodyHit`](BoxBodyHit.md) · [`BoxBodyMoverOptions`](BoxBodyMoverOptions.md) · [`BoxBodyOptions`](BoxBodyOptions.md) · [`BoxBodyQueries`](BoxBodyQueries.md) · [`BoxBodyTransform`](BoxBodyTransform.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-body-query.ts#L72`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-body-query.ts#L72)

<!-- END GENERATED -->
