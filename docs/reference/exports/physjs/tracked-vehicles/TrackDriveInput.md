[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackDriveInput

# TrackDriveInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-drive.ts:119`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/track-drive.ts#L119)

**Usage**

```ts
interface TrackDriveInput
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TrackDriveInput } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackDriveInput
```

## Public Members

<a id="member-brakemodel"></a>
- `readonly brakeModel?: "sampled" | "shaft"` — Use constant torque opposing the entering axle rate for service brakes. Default shaft brakes and the parking brake can hold a stationary shaft.
<a id="member-torque"></a>
- `readonly torque: number` — Signed input torque (N m) about chassis +Z on the pinion if fitted, otherwise +X on the carrier. Reacted on the chassis.
<a id="member-lock"></a>
- `readonly lock?: number` — Fractions of capacity, each in [0,1]. Omitted packs release.
<a id="member-leftbrake"></a>
- `readonly leftBrake?: number` — *Unverified: no doc comment*
<a id="member-rightbrake"></a>
- `readonly rightBrake?: number` — *Unverified: no doc comment*
<a id="member-brake"></a>
- `readonly brake?: number` — Common service brake in [0,1], additive with the individual brakes.
<a id="member-steering"></a>
- `readonly steering?: number` — Inner brake command in [-1,1]. Positive brakes the right track.
<a id="member-parkingbrake"></a>
- `readonly parkingBrake?: boolean` — Request full modulation of both brakes, subject to their available torque.

## See Also

[`applyTrackDrive`](applyTrackDrive.md) · [`createTrackDrive`](createTrackDrive.md) · [`getTrackDriveState`](getTrackDriveState.md) · [`RoutedTrackDriveOptions`](RoutedTrackDriveOptions.md) · [`TrackDrive`](TrackDrive.md) · [`TrackDriveOptions`](TrackDriveOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-drive.ts#L119`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/track-drive.ts#L119)

<!-- END GENERATED -->
