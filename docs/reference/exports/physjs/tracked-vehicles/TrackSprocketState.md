[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackSprocketState

# TrackSprocketState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-drive.ts:138`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/track-drive.ts#L138)

**Usage**

```ts
interface TrackSprocketState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TrackSprocketState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackSprocketState
```

## Public Members

<a id="member-speed"></a>
- `readonly speed: number` — Axle speed relative to the chassis (rad/s).
<a id="member-torque"></a>
- `readonly torque: number` — Combined output from the differential, lock and brake, about +X (N m).
<a id="member-power"></a>
- `readonly power: number` — Signed power delivered to this axle relative to the chassis (W).

## See Also

[`applyTrackDrive`](applyTrackDrive.md) · [`createTrackDrive`](createTrackDrive.md) · [`getTrackDriveState`](getTrackDriveState.md) · [`RoutedTrackDriveOptions`](RoutedTrackDriveOptions.md) · [`TrackDrive`](TrackDrive.md) · [`TrackDriveInput`](TrackDriveInput.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-drive.ts#L138`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/track-drive.ts#L138)

<!-- END GENERATED -->
