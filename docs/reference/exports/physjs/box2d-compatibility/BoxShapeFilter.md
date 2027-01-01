[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxShapeFilter

# BoxShapeFilter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-filters.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-filters.ts#L24)

**Usage**

```ts
interface BoxShapeFilter
```

Collision bits, group override and custom filter flag for a shape.

## Import

```ts
import type { BoxShapeFilter } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxShapeFilter
```

## Public Members

<a id="member-groupindex"></a>
- `readonly groupIndex: number` — *Unverified: no doc comment*
<a id="member-enablecustomfiltering"></a>
- `readonly enableCustomFiltering: boolean` — *Unverified: no doc comment*
<a id="member-proxycategorybits"></a>
- `readonly proxyCategoryBits?: bigint` — Box3D leaf category retained by a nonregenerating edit until proxy recreation.
<a id="member-shapeid"></a>
- `readonly shapeId?: bigint` — Unavailable for hand-authored bindings without native shape slots.
<a id="member-sensorbounds"></a>
- `readonly sensorBounds?: Aabb` — Local outer box of a Box3D hull, mesh, height field or compound. Stored on the first part for directed sensors, sweeps and ordered compound contacts.
<a id="member-compound"></a>
- `readonly compound?: boolean` — Part of a single Box3D compound. Its triangle children use a different CCD core.
<a id="member-childindex"></a>
- `readonly childIndex?: number` — Zero-based Box3D child ordinal, omitted outside compounds or on older bindings.
<a id="member-childorder"></a>
- `readonly childOrder?: number` — Compound tree visit rank used for Box TOI refinement and solid contact admission.
<a id="member-childbounds"></a>
- `readonly childBounds?: Aabb` — Local Box3D compound tree leaf on the first collider of each child. Used for ordered solid contact admission.
<a id="member-meshface"></a>
- `readonly meshFace?: true` — Standalone mesh face, distinguished from a height cell during Box TOI refinement.
<a id="member-triangleindex"></a>
- `readonly triangleIndex?: number` — Box3D mesh triangle or height-field face, including any hole offsets.
<a id="member-categorybits"></a>
- `readonly categoryBits: bigint` — *Unverified: no doc comment*
<a id="member-maskbits"></a>
- `readonly maskBits: bigint` — *Unverified: no doc comment*

## See Also

[`boxContactFilter`](boxContactFilter.md) · [`BoxCustomFilter`](BoxCustomFilter.md) · [`BoxFilterShape`](BoxFilterShape.md) · [`boxQueryFilter`](boxQueryFilter.md) · [`BoxQueryFilter`](BoxQueryFilter-interface-2.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-filters.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-filters.ts#L24)

<!-- END GENERATED -->
