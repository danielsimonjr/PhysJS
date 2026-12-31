[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxBodyHit

# BoxBodyHit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-body-query.ts:63`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/box-body-query.ts#L63)

**Usage**

```ts
interface BoxBodyHit
```

Body casts return world points. The normal is zero on initial overlap.

## Import

```ts
import type { BoxBodyHit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxBodyHit
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-fraction"></a>
- `readonly fraction: number` — *Unverified: no doc comment*
<a id="member-distance"></a>
- `readonly distance: number` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: readonly [number, number, number]` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: readonly [number, number, number]` — *Unverified: no doc comment*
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

[`BoxBodyCastOptions`](BoxBodyCastOptions.md) · [`BoxBodyMoverOptions`](BoxBodyMoverOptions.md) · [`BoxBodyOptions`](BoxBodyOptions.md) · [`BoxBodyPlane`](BoxBodyPlane.md) · [`BoxBodyQueries`](BoxBodyQueries.md) · [`BoxBodyTransform`](BoxBodyTransform.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-body-query.ts#L63`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/box-body-query.ts#L63)

<!-- END GENERATED -->
