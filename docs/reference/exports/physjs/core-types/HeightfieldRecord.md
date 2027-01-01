[PhysJS Reference](../../index.md) / [Core Types](index.md) / HeightfieldRecord

# HeightfieldRecord

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/collider.ts:152`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/core/src/types/collider.ts#L152)

**Usage**

```ts
interface HeightfieldRecord
```

Stored state of a live 2D or 3D heightfield attached to a body.

## Import

```ts
import type { HeightfieldRecord } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HeightfieldRecord
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-dims"></a>
- `readonly dims: 2 | 3` — *Unverified: no doc comment*
<a id="member-heights"></a>
- `readonly heights: Float64Array<ArrayBufferLike>` — Row-major flat vertex heights (`NaN` marks a missing vertex / hole).
<a id="member-size"></a>
- `readonly size: readonly number[]` — Grid vertex counts: `[cols]` in 2D, `[cols, rows]` in 3D.
<a id="member-origin"></a>
- `readonly origin: readonly number[]` — *Unverified: no doc comment*
<a id="member-spacing"></a>
- `readonly spacing: readonly number[]` — *Unverified: no doc comment*
<a id="member-holes"></a>
- `readonly holes?: Uint8Array<ArrayBufferLike>` — Optional cell-level hole mask (`1` = hole, `0` = solid).
<a id="member-materials"></a>
- `readonly materials?: readonly Partial<Record<"friction" | "rollingResistance" | "rollingFriction" | "spinningFriction" | "restitution" | "youngModulus" | "poissonRatio" | "adhesion", number>>[]` — Optional material palette applied over `settings`.
<a id="member-materialids"></a>
- `readonly materialIds?: Uint32Array<ArrayBufferLike>` — Optional per-cell palette index into `materials`.
<a id="member-onesided"></a>
- `readonly oneSided?: boolean` — 2D one-sided orientation (front faces +Y).
<a id="member-cornerpolicy"></a>
- `readonly cornerPolicy?: ChainCornerPolicy` — 2D one-sided corner ownership policy.
<a id="member-clockwise"></a>
- `readonly clockwise?: boolean` — 3D alternate cell diagonal split.
<a id="member-settings"></a>
- `readonly settings: Partial<Omit<ColliderDescriptor, "rotation" | "shape" | "offset" | "density" | "contributesMass" | "userData">>` — Shared surface defaults applied when creating or refilling cells.
<a id="member-cellhandles"></a>
- `readonly cellHandles: Uint32Array<ArrayBufferLike>` — Per-cell handle table (`0` for holes; 1 entry per cell in 2D, 2 entries per cell in 3D).
<a id="member-handles"></a>
- `readonly handles: readonly ColliderHandle[]` — Active collider handles owned by this heightfield.

## See Also

[`ChainCornerPolicy`](ChainCornerPolicy.md) · [`ChainHandle`](ChainHandle.md) · [`ChainRecord`](ChainRecord.md) · [`ColliderDescriptor`](ColliderDescriptor.md) · [`ColliderHandle`](ColliderHandle.md) · [`ColliderMassProperties`](ColliderMassProperties.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/collider.ts#L152`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/core/src/types/collider.ts#L152)

<!-- END GENERATED -->
