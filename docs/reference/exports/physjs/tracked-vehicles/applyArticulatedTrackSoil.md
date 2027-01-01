[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / applyArticulatedTrackSoil

# applyArticulatedTrackSoil

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1540`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/articulated-track.ts#L1540)

**Usage**

```ts
applyArticulatedTrackSoil(world, soil, tracks, dt)
```

Queue the soil wrench on each actual shoe before step(). Submit all tracks on the same grid together, including any shoes detached by a broken pin.

## Import

```ts
import { applyArticulatedTrackSoil } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyArticulatedTrackSoil(world: World, soil: Soil, tracks: readonly ArticulatedTrack[], dt: number): ArticulatedTrackSoilReaction[]
```

## See Also

[`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md) · [`DoublePinTrackOptions`](DoublePinTrackOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1540`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/articulated-track.ts#L1540)

<!-- END GENERATED -->
