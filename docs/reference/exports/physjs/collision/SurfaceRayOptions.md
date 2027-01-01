[PhysJS Reference](../../index.md) / [Collision](index.md) / SurfaceRayOptions

# SurfaceRayOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/local-ray.ts:8`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/local-ray.ts#L8)

**Usage**

```ts
interface SurfaceRayOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { SurfaceRayOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SurfaceRayOptions
```

## Public Members

<a id="member-features"></a>
- `readonly features?: boolean` — Identify the local feature and hit point. Defaults to false.
<a id="member-solid"></a>
- `readonly solid?: boolean` — False finds the exit surface when starting inside. Defaults to true.
<a id="member-rayconvention"></a>
- `readonly rayConvention?: "physjs" | "rapier"` — Use Rapier face numbers on boxes and its solid-interior normals for boxes, balls and capsules.

## See Also

[`SurfaceRayHit`](SurfaceRayHit.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/local-ray.ts#L8`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/local-ray.ts#L8)

<!-- END GENERATED -->
