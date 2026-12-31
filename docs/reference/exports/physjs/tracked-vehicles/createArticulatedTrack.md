[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / createArticulatedTrack

# createArticulatedTrack

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:661`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/articulated-track.ts#L661)

**Usage**

```ts
createArticulatedTrack(world, chassis, config)
```

Construct a closed chain around the driven rear sprocket and free idler. Use setJointMotor(world, track.sprocket.axle, speed, torque) to drive or brake it.

## Import

```ts
import { createArticulatedTrack } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function createArticulatedTrack(world: World, chassis: BodyHandle, config: ArticulatedTrackOptions | RoutedTrackOptions): ArticulatedTrack
```

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`DoublePinTrackOptions`](DoublePinTrackOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L661`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/articulated-track.ts#L661)

<!-- END GENERATED -->
