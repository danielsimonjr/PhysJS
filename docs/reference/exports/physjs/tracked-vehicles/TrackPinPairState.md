[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackPinPairState

# TrackPinPairState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:293`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L293)

**Usage**

```ts
interface TrackPinPairState
```

Resultant on the following link(s) at a pair of outboard pins.

## Import

```ts
import type { TrackPinPairState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackPinPairState
```

## Public Members

<a id="member-activepins"></a>
- `readonly activePins: number` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: readonly number[]` — Midpoint of the two following-link anchors in world coordinates (m).
<a id="member-force"></a>
- `readonly force: readonly number[]` — Net force (N) and net moment about point (N m), in world coordinates.
<a id="member-torque"></a>
- `readonly torque: readonly number[]` — *Unverified: no doc comment*
<a id="member-tension"></a>
- `readonly tension: number` — Sum of signed tensions in the two preceding links' tangent frames (N).

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L293`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L293)

<!-- END GENERATED -->
