[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackDriveOptions

# TrackDriveOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-drive.ts:28`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/track-drive.ts#L28)

**Usage**

```ts
interface TrackDriveOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TrackDriveOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackDriveOptions
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — Differential ID and prefix for the clutch IDs.
<a id="member-gauge"></a>
- `readonly gauge: number` — Distance between the two belt centre lines along chassis X (m).
<a id="member-track"></a>
- `readonly track: Omit<ArticulatedTrackOptions, "continuousDrive">` — Common geometry. The centre is midway between both belts.
<a id="member-carrier"></a>
- `readonly carrier: { readonly mass: number; readonly inertia: NumericInput; }` — Additional carrier body at the centre, in kg and principal kg m².
<a id="member-conical"></a>
- `readonly conical?: { readonly ratio: number; readonly mass: number; readonly inertia: NumericInput; }` — Optional longitudinal drive shaft and ideal right-angle reduction. Ratio is carrier speed / pinion speed in (0,1), both relative to the chassis.
<a id="member-locktorque"></a>
- `readonly lockTorque: number` — Maximum torque transferred between the two sprockets (N m).
<a id="member-braketorque"></a>
- `readonly brakeTorque: number` — Maximum torque of each individual brake (N m).
<a id="member-lockthermal"></a>
- `readonly lockThermal?: ClutchThermalOptions` — Optional independent heating, fade and wear of the three friction packs.
<a id="member-brakethermal"></a>
- `readonly brakeThermal?: ClutchThermalOptions` — *Unverified: no doc comment*

## See Also

[`applyTrackDrive`](applyTrackDrive.md) · [`createTrackDrive`](createTrackDrive.md) · [`getTrackDriveState`](getTrackDriveState.md) · [`RoutedTrackDriveOptions`](RoutedTrackDriveOptions.md) · [`TrackDrive`](TrackDrive.md) · [`TrackDriveInput`](TrackDriveInput.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-drive.ts#L28`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/track-drive.ts#L28)

<!-- END GENERATED -->
