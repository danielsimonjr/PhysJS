[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / setTrackBogiePreload

# setTrackBogiePreload

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1356`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/articulated-track.ts#L1356)

**Usage**

```ts
setTrackBogiePreload(world, bogie, input)
```

Adjust the spring loads at the assembled pose without moving the pivot. Force acts downward (N), signed torque about chassis +X (N m).

## Import

```ts
import { setTrackBogiePreload } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function setTrackBogiePreload(world: World, bogie: TrackBogie, input: { readonly force?: number; readonly torque?: number; }): void
```

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1356`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/articulated-track.ts#L1356)

<!-- END GENERATED -->
