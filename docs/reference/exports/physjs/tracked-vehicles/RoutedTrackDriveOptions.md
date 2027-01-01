[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / RoutedTrackDriveOptions

# RoutedTrackDriveOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-drive.ts:55`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/track-drive.ts#L55)

**Usage**

```ts
interface RoutedTrackDriveOptions
```

Separate measured pin routes, roller stations and wheel mass properties for each belt. Track centre now locates the midpoint of the two sprocket centres.

## Import

```ts
import type { RoutedTrackDriveOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RoutedTrackDriveOptions
```

## Public Members

<a id="member-track"></a>
- `readonly track: Omit<RoutedTrackOptions, "continuousDrive" | "route">` — *Unverified: no doc comment*
<a id="member-routes"></a>
- `readonly routes: { readonly left: TrackRoute; readonly right: TrackRoute; readonly mirrorMounts?: boolean; }` — *Unverified: no doc comment*
<a id="member-id"></a>
- `readonly id: string` — Differential ID and prefix for the clutch IDs.
<a id="member-gauge"></a>
- `readonly gauge: number` — Distance between the two belt centre lines along chassis X (m).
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

[`applyTrackDrive`](applyTrackDrive.md) · [`createTrackDrive`](createTrackDrive.md) · [`getTrackDriveState`](getTrackDriveState.md) · [`TrackDrive`](TrackDrive.md) · [`TrackDriveInput`](TrackDriveInput.md) · [`TrackDriveOptions`](TrackDriveOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-drive.ts#L55`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/track-drive.ts#L55)

<!-- END GENERATED -->
