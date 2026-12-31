[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / createTrackDrive

# createTrackDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-drive.ts:174`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/track-drive.ts#L174)

**Usage**

```ts
createTrackDrive(world, chassis, options)
```

Build two belts, a freely rotating input and three friction packs atomically. The differential constrains twice the carrier speed to the sum of the axle speeds.

## Import

```ts
import { createTrackDrive } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createTrackDrive(world: World, chassis: BodyHandle, options: TrackDriveOptions | RoutedTrackDriveOptions): TrackDrive
```

## See Also

[`applyTrackDrive`](applyTrackDrive.md) · [`getTrackDriveState`](getTrackDriveState.md) · [`RoutedTrackDriveOptions`](RoutedTrackDriveOptions.md) · [`TrackDrive`](TrackDrive.md) · [`TrackDriveInput`](TrackDriveInput.md) · [`TrackDriveOptions`](TrackDriveOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-drive.ts#L174`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/track-drive.ts#L174)

<!-- END GENERATED -->
