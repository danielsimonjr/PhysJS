[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackBandOptions

# TrackBandOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-band.ts:8`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/track-band.ts#L8)

**Usage**

```ts
interface TrackBandOptions
```

Compliant belt between neighboring tread bodies, sharing their backing thickness.

## Import

```ts
import type { TrackBandOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackBandOptions
```

## Public Members

<a id="member-length"></a>
- `readonly length: number` — Straight web length between the two tread bodies (m), less than one pitch.
<a id="member-segments"></a>
- `readonly segments: number` — Number of web bodies per pitch, at least one.
<a id="member-mass"></a>
- `readonly mass: number` — Total mass of one web in kg, shared equally between its segments.
<a id="member-segmentinertia"></a>
- `readonly segmentInertia: NumericInput` — Principal moments of one web segment in local XYZ order (kg m²).
<a id="member-shoeinertia"></a>
- `readonly shoeInertia: NumericInput` — Principal moments of one complete tread body in local XYZ order (kg m²).
<a id="member-padlength"></a>
- `readonly padLength: number` — Size of the outer contact pad along and normal to the belt (m).
<a id="member-padthickness"></a>
- `readonly padThickness: number` — *Unverified: no doc comment*

## See Also

[`TrackBand`](TrackBand.md) · [`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`applyTrackDrive`](applyTrackDrive.md) · [`applyTrackedVehicle`](applyTrackedVehicle.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-band.ts#L8`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/track-band.ts#L8)

<!-- END GENERATED -->
