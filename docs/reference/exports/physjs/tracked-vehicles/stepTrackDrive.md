[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / stepTrackDrive

# stepTrackDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-ground.ts:173`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/track-ground.ts#L173)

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
- Source [`functions/src/track-ground.ts#L173`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/track-ground.ts#L173)

<!-- END GENERATED -->
