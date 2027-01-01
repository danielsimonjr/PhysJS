[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / stepTrackDrive

# stepTrackDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-ground.ts:174`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/track-ground.ts#L174)

**Usage**

```ts
stepTrackDrive(w, d, input, dt, options)
```

Queue torque, modulate brakes, load the drawbar and advance the whole world once. Commit the trial only after all contact telemetry has been collected.

## Import

```ts
import { stepTrackDrive } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepTrackDrive(w: World, d: TrackDrive, input: TrackDriveInput, dt: number, options: TrackDriveStep): TrackDriveMotion
```

## See Also

[`measureTrackDrive`](measureTrackDrive.md) · [`TrackDriveMotion`](TrackDriveMotion.md) · [`TrackDriveStep`](TrackDriveStep.md) · [`TrackGroundState`](TrackGroundState.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-ground.ts#L174`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/track-ground.ts#L174)

<!-- END GENERATED -->
