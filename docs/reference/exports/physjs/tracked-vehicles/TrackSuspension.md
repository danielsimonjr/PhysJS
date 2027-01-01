[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackSuspension

# TrackSuspension

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:75`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L75)

**Usage**

```ts
interface TrackSuspension
```

A guided axle with a linear spring, viscous damper and two travel stops.

## Import

```ts
import type { TrackSuspension } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackSuspension
```

## Public Members

<a id="member-stiffness"></a>
- `readonly stiffness: number` — Positive spring rate, N/m.
<a id="member-damping"></a>
- `readonly damping?: number` — Viscous resistance in N s/m. Defaults to zero.
<a id="member-preload"></a>
- `readonly preload?: number` — Spring force at the initial geometry, N. Positive presses outward.
<a id="member-limits"></a>
- `readonly limits: NumericInput` — Signed travel interval in metres. Must include the initial zero position.

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L75`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L75)

<!-- END GENERATED -->
