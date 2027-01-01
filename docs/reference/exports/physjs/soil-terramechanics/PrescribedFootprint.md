[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / PrescribedFootprint

# PrescribedFootprint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soil.ts:127`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L127)

**Usage**

```ts
interface PrescribedFootprint
```

Horizontal bottom surface with prescribed world center, velocity and angular velocity.

## Import

```ts
import type { PrescribedFootprint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PrescribedFootprint
```

## Public Members

<a id="member-angularvelocity"></a>
- `readonly angularVelocity?: readonly number[]` — *Unverified: no doc comment*
<a id="member-shear"></a>
- `readonly shear?: SoilContactShear` — *Unverified: no doc comment*
<a id="member-center"></a>
- `readonly center: readonly number[]` — *Unverified: no doc comment*
<a id="member-width"></a>
- `readonly width: number` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length: number` — *Unverified: no doc comment*
<a id="member-yaw"></a>
- `readonly yaw?: number` — Rotation around +Y in radians, positive toward +X from +Z.
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — *Unverified: no doc comment*

## See Also

[`applySoil`](applySoil.md) · [`createSoil`](createSoil.md) · [`previewSoil`](previewSoil.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`Soil`](Soil.md) · [`soilComposition`](soilComposition.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L127`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L127)

<!-- END GENERATED -->
