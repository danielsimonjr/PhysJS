[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / createArticulatedTrack

# createArticulatedTrack

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:661`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/articulated-track.ts#L661)

**Usage**

```ts
createArticulatedTrack(world, chassis, config)
```

Construct a closed chain around the driven rear sprocket and free idler. Use setJointMotor(world, track.sprocket.axle, speed, torque) to drive or brake it.

## Import

```ts
import { createArticulatedTrack } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createArticulatedTrack(world: World, chassis: BodyHandle, config: ArticulatedTrackOptions | RoutedTrackOptions): ArticulatedTrack
```

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`DoublePinTrackOptions`](DoublePinTrackOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L661`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/articulated-track.ts#L661)

<!-- END GENERATED -->
