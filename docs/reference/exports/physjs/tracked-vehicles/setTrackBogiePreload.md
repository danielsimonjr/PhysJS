[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / setTrackBogiePreload

# setTrackBogiePreload

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1356`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/articulated-track.ts#L1356)

**Usage**

```ts
setTrackBogiePreload(world, bogie, input)
```

Adjust the spring loads at the assembled pose without moving the pivot. Force acts downward (N), signed torque about chassis +X (N m).

## Import

```ts
import { setTrackBogiePreload } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setTrackBogiePreload(world: World, bogie: TrackBogie, input: { readonly force?: number; readonly torque?: number; }): void
```

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1356`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/articulated-track.ts#L1356)

<!-- END GENERATED -->
