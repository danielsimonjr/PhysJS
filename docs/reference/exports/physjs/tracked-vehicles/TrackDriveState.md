[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackDriveState

# TrackDriveState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-drive.ts:147`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/track-drive.ts#L147)

**Usage**

```ts
interface TrackDriveState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TrackDriveState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackDriveState
```

## Public Members

<a id="member-differential"></a>
- `readonly differential: PlanetaryState` — Carrier, left and right in port order.
<a id="member-conical"></a>
- `readonly conical?: { readonly speed: number; readonly speedError: number; readonly pinionTorque: number; readonly carrierTorque: number; readonly housingTorque: number[]; }` — Signed mesh reactions (N m) and speeds (rad/s), when fitted.
<a id="member-lock"></a>
- `readonly lock: ClutchState` — *Unverified: no doc comment*
<a id="member-leftbrake"></a>
- `readonly leftBrake: ClutchState` — *Unverified: no doc comment*
<a id="member-rightbrake"></a>
- `readonly rightBrake: ClutchState` — *Unverified: no doc comment*
<a id="member-left"></a>
- `readonly left: TrackSprocketState` — *Unverified: no doc comment*
<a id="member-right"></a>
- `readonly right: TrackSprocketState` — *Unverified: no doc comment*
<a id="member-slippower"></a>
- `readonly slipPower: number` — Sum of resisting torque times final slip speed in the three packs (W).

## See Also

[`applyTrackDrive`](applyTrackDrive.md) · [`createTrackDrive`](createTrackDrive.md) · [`getTrackDriveState`](getTrackDriveState.md) · [`RoutedTrackDriveOptions`](RoutedTrackDriveOptions.md) · [`TrackDrive`](TrackDrive.md) · [`TrackDriveInput`](TrackDriveInput.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-drive.ts#L147`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/track-drive.ts#L147)

<!-- END GENERATED -->
