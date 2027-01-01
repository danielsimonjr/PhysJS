[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxFilterShape

# BoxFilterShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-filters.ts:50`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-filters.ts#L50)

**Usage**

```ts
interface BoxFilterShape
```

Shape identity and filter data supplied to a custom contact filter.

## Import

```ts
import type { BoxFilterShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxFilterShape
```

## Public Members

<a id="member-collider"></a>
- `readonly collider: ColliderHandle` — *Unverified: no doc comment*
<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-sensor"></a>
- `readonly sensor: boolean` — *Unverified: no doc comment*
<a id="member-contactframe"></a>
- `readonly contactFrame?: number` — One-based recorded step for a new solid pair in Box contact callback mode. Continues across retained checkpoints, starts at one after a native image.
<a id="member-sweep"></a>
- `readonly sweep?: true` — Set only for a target-first, shape-level native sweep decision.
<a id="member-sensorquery"></a>
- `readonly sensorQuery?: true` — Frame-end sensor query. A is the sensor and B the prospective visitor.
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

[`boxContactFilter`](boxContactFilter.md) · [`BoxCustomFilter`](BoxCustomFilter.md) · [`boxQueryFilter`](boxQueryFilter.md) · [`BoxQueryFilter`](BoxQueryFilter-interface-2.md) · [`BoxShapeFilter`](BoxShapeFilter.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-filters.ts#L50`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-filters.ts#L50)

<!-- END GENERATED -->
