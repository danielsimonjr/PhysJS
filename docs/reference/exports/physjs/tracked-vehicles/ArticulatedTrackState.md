[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / ArticulatedTrackState

# ArticulatedTrackState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:305`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L305)

**Usage**

```ts
interface ArticulatedTrackState
```

Measured state of an articulated track.

## Import

```ts
import type { ArticulatedTrackState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ArticulatedTrackState
```

## Public Members

<a id="member-angularvelocity"></a>
- `readonly angularVelocity: number` — Sprocket rotation relative to the chassis, in rad/s about chassis +X.
<a id="member-drivetorque"></a>
- `readonly driveTorque: number` — Last motor reaction on the sprocket, in N m along the axle.
<a id="member-speed"></a>
- `readonly speed: number` — Mean shoe velocity along the local belt tangent relative to the chassis (m/s).
<a id="member-pins"></a>
- `readonly pins: readonly TrackPinState[]` — *Unverified: no doc comment*
<a id="member-pinpairs"></a>
- `readonly pinPairs?: readonly TrackPinPairState[]` — Paired connectors only. Stations 2i and 2i+1 flank the connector pair after shoe i.
<a id="member-maxpingap"></a>
- `readonly maxPinGap: number` — Maximum gap among connected pins (m).

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`createArticulatedTrack`](createArticulatedTrack.md) · [`DoublePinTrackOptions`](DoublePinTrackOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L305`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L305)

<!-- END GENERATED -->
