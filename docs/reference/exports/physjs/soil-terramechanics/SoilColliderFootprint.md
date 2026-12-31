[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / SoilColliderFootprint

# SoilColliderFootprint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soil-geometry.ts:18`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/soil-geometry.ts#L18)

**Usage**

```ts
interface SoilColliderFootprint
```

Use the exposed underside of a union of physical colliders for soil contact.

## Import

```ts
import type { SoilColliderFootprint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoilColliderFootprint
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-colliders"></a>
- `readonly colliders: "all" | readonly ColliderHandle[]` — Resolve all current colliders, or select handles owned by this body.
<a id="member-width"></a>
- `readonly width?: number` — Override the connected patch's effective Bekker width in metres.
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — Additional belt or tread velocity in local coordinates, m/s.
<a id="member-shear"></a>
- `readonly shear?: SoilContactShear` — *Unverified: no doc comment*

## See Also

[`applySoil`](applySoil.md) · [`BulldozingOptions`](BulldozingOptions.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil-geometry.ts#L18`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/soil-geometry.ts#L18)

<!-- END GENERATED -->
