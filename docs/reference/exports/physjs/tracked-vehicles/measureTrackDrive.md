[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / measureTrackDrive

# measureTrackDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-ground.ts:95`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/track-ground.ts#L95)

**Usage**

```ts
measureTrackDrive(w, d, terrain, contacts, dt)
```

Measure one drive from the postSolve records of an ordinary world step. Call once per drive after advancing a world which contains multiple vehicles.

## Import

```ts
import { measureTrackDrive } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function measureTrackDrive(w: World, d: TrackDrive, terrain: readonly BodyHandle[], contacts: readonly SolvedContact[], dt: number): TrackDriveMotion
```

## See Also

[`stepTrackDrive`](stepTrackDrive.md) · [`TrackDriveMotion`](TrackDriveMotion.md) · [`TrackDriveStep`](TrackDriveStep.md) · [`TrackGroundState`](TrackGroundState.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-ground.ts#L95`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/track-ground.ts#L95)

<!-- END GENERATED -->
