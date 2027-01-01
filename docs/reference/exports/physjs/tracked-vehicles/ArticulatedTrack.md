[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / ArticulatedTrack

# ArticulatedTrack

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:217`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/articulated-track.ts#L217)

**Usage**

```ts
interface ArticulatedTrack
```

Bodies and connections of an articulated track.

## Import

```ts
import type { ArticulatedTrack } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ArticulatedTrack
```

## Public Members

<a id="member-chassis"></a>
- `readonly chassis: BodyHandle` — *Unverified: no doc comment*
<a id="member-pitch"></a>
- `readonly pitch: number` — *Unverified: no doc comment*
<a id="member-pitchradius"></a>
- `readonly pitchRadius: number` — *Unverified: no doc comment*
<a id="member-wheelbase"></a>
- `readonly wheelbase: number` — *Unverified: no doc comment*
<a id="member-sprocket"></a>
- `readonly sprocket: TrackWheel` — *Unverified: no doc comment*
<a id="member-idler"></a>
- `readonly idler: TrackWheel` — *Unverified: no doc comment*
<a id="member-idlercarrier"></a>
- `readonly idlerCarrier?: TrackIdler` — Present only for a separate guided idler body.
<a id="member-distanceidler"></a>
- `readonly distanceIdler?: TrackDistanceIdler` — Present only for a pivoting idler linked to a road arm.
<a id="member-roadwheels"></a>
- `readonly roadWheels: readonly TrackWheel[]` — *Unverified: no doc comment*
<a id="member-bogies"></a>
- `readonly bogies?: readonly TrackBogie[]` — Present for paired road wheel mounts.
<a id="member-arms"></a>
- `readonly arms?: readonly TrackArm[]` — Independent swinging carriers, in road-wheel order from rear to front.
<a id="member-shoes"></a>
- `readonly shoes: readonly BodyHandle[]` — *Unverified: no doc comment*
<a id="member-band"></a>
- `readonly band?: TrackBand` — Present when assembled with a compliant web between the treads.
<a id="member-doublepin"></a>
- `readonly doublePin?: { readonly length: number; readonly pairSpacing?: number; readonly connectors: readonly BodyHandle[]; }` — Connectors follow each shoe in belt order, left then right for a pair.
<a id="member-pinbending"></a>
- `readonly pinBending?: true` — Present when the hinges were assembled with torsional resistance.
<a id="member-pins"></a>
- `readonly pins: readonly JointHandle[]` — Single-pin i leads to the next shoe. In double-pin layouts 2i leads to connector i and 2i+1 leads from it to the next shoe. For a continuous band, each shoe starts a sequence of segmentsPerShoe + 1 pins.

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md) · [`DoublePinTrackOptions`](DoublePinTrackOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L217`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/articulated-track.ts#L217)

<!-- END GENERATED -->
