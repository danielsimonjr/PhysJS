[PhysJS Reference](../../index.md) / [Collision](index.md) / SurfaceProjection

# SurfaceProjection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/projection.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/projection.ts#L21)

**Usage**

```ts
interface SurfaceProjection
```

Nearest point on the surface even when the query is inside the solid.

## Import

```ts
import type { SurfaceProjection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SurfaceProjection
```

## Public Members

<a id="member-feature"></a>
- `readonly feature: ShapeFeature` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: Triple` — World boundary point, metres.
<a id="member-localpoint"></a>
- `readonly localPoint: Triple` — Same boundary point in the local shape frame.
<a id="member-normal"></a>
- `readonly normal: Triple` — Outward normal, or toward the query for a two-sided sheet.
<a id="member-inside"></a>
- `readonly inside: boolean` — True on or inside the boundary.
<a id="member-distance"></a>
- `readonly distance: number` — Distance to the boundary in metres.
<a id="member-signeddistance"></a>
- `readonly signedDistance: number` — Negative in the interior.

## See Also

[`ShapeFeature`](ShapeFeature.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/projection.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/projection.ts#L21)

<!-- END GENERATED -->
