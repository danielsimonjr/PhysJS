[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / trackBogieHydraulicAttachment

# trackBogieHydraulicAttachment

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1334`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/articulated-track.ts#L1334)

**Usage**

```ts
trackBogieHydraulicAttachment(world, bogie, referenceLength)
```

Fit a vertical hydraulic strut to a sprung walking beam. The fixed pin is referenceLength metres above the unloaded pivot. The moving pin is at the beam pivot, so positive hydraulic stroke follows suspension extension.

## Import

```ts
import { trackBogieHydraulicAttachment } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function trackBogieHydraulicAttachment(world: World, bogie: TrackBogie, referenceLength: number): HydraulicAttachment
```

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1334`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/articulated-track.ts#L1334)

<!-- END GENERATED -->
