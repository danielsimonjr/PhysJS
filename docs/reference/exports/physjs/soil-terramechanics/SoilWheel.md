[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / SoilWheel

# SoilWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/soil-wheel.ts:17`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil-wheel.ts#L17)

**Usage**

```ts
interface SoilWheel
```

World-space cylinder with prescribed velocity and rotation.

## Import

```ts
import type { SoilWheel } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoilWheel
```

## Public Members

<a id="member-center"></a>
- `readonly center: readonly number[]` — World hub and axle direction.
<a id="member-axis"></a>
- `readonly axis: readonly number[]` — *Unverified: no doc comment*
<a id="member-radius"></a>
- `readonly radius: number` — Outside radius and full tread width, in m.
<a id="member-width"></a>
- `readonly width: number` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity?: readonly number[]` — World hub velocity in m/s.
<a id="member-angularvelocity"></a>
- `readonly angularVelocity?: readonly number[]` — Total world angular velocity in rad/s, including spindle spin.
<a id="member-shear"></a>
- `readonly shear?: SoilContactShear` — *Unverified: no doc comment*
<a id="member-covered"></a>
- `readonly covered?: (x: number, z: number) => boolean` — Return true at a world X,Z sample covered by another support. Must be read-only.

## See Also

[`SoilContactShear`](SoilContactShear.md) · [`applySoil`](applySoil.md) · [`BulldozingOptions`](BulldozingOptions.md) · [`createSoil`](createSoil.md) · [`PrescribedFootprint`](PrescribedFootprint.md) · [`previewSoil`](previewSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil-wheel.ts#L17`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil-wheel.ts#L17)

<!-- END GENERATED -->
