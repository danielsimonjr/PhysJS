[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / ArticulatedTrackOptions

# ArticulatedTrackOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:142`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/articulated-track.ts#L142)

**Usage**

```ts
interface ArticulatedTrackOptions
```

One track, mounted in the chassis frame with +Y up and +Z forward.

## Import

```ts
import type { ArticulatedTrackOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ArticulatedTrackOptions
```

## Public Members

<a id="member-center"></a>
- `readonly center: NumericInput` — Midpoint between the end axles in chassis coordinates (m).
<a id="member-pitch"></a>
- `readonly pitch: number` — Straight pitch from one shoe to the next (m), including any connector.
<a id="member-doublepin"></a>
- `readonly doublePin?: DoublePinTrackOptions` — Insert one or two connector bodies between neighboring shoes. Default single pin.
<a id="member-band"></a>
- `readonly band?: TrackBandOptions` — Replace pin links with a compliant web. Requires pinBushing and implicit pinBending.
<a id="member-pinbushing"></a>
- `readonly pinBushing?: TrackPinBushingOptions` — Replace rigid pin translation and tilt constraints with compliant bearings.
<a id="member-pinbending"></a>
- `readonly pinBending?: { readonly integration?: "implicit" | "sampled"; readonly stiffness: number; readonly damping?: number; readonly restAngle?: number; }` — Optional torsional resistance at every physical hinge between track links.
<a id="member-teeth"></a>
- `readonly teeth: number` — Even number of teeth on the rear sprocket.
<a id="member-straightshoes"></a>
- `readonly straightShoes: number` — Number of shoes along each initial straight run.
<a id="member-roadwheels"></a>
- `readonly roadWheels?: number` — Equally spaced road wheels between the end axles. Defaults to zero.
<a id="member-bogie"></a>
- `readonly bogie?: TrackBogieOptions` — Pair road wheels from rear to front using identical rocker beams.
<a id="member-roadsuspension"></a>
- `readonly roadSuspension?: TrackSuspension` — Independent spring mounts along the local −Y of the chassis or beam.
<a id="member-roadarm"></a>
- `readonly roadArm?: TrackArmOptions` — One independent torsion-bar carrier per wheel. Excludes bogies and vertical guides.
<a id="member-idlertensioner"></a>
- `readonly idlerTensioner?: TrackSuspension` — Idler tension spring along chassis +Z. Omit for a rigid bearing.
<a id="member-idlercarrier"></a>
- `readonly idlerCarrier?: TrackIdlerOptions` — Separate massive carrier, guide and offset tensioner. Excludes idlerTensioner.
<a id="member-distanceidler"></a>
- `readonly distanceIdler?: TrackDistanceIdlerOptions` — Revolute idler driven by a variable-length link to the nearest road arm.
<a id="member-width"></a>
- `readonly width: number` — Size of a tread along the axle and along the outward normal (m).
<a id="member-thickness"></a>
- `readonly thickness: number` — *Unverified: no doc comment*
<a id="member-shoemass"></a>
- `readonly shoeMass: number` — Mass of each shoe and each wheel (kg).
<a id="member-wheelmass"></a>
- `readonly wheelMass: number` — *Unverified: no doc comment*
<a id="member-friction"></a>
- `readonly friction: number` — Tread friction. Tooth engagement is by shape.
<a id="member-rollerfriction"></a>
- `readonly rollerFriction?: number` — Friction on the free-running idler and road wheels. Defaults to 0.45.
<a id="member-continuousdrive"></a>
- `readonly continuousDrive?: boolean` — Record unwrapped rotation for coupling the sprocket to shafts. Default false.
<a id="member-pinbreakforce"></a>
- `readonly pinBreakForce?: number` — Optional force threshold (N) at which a shoe pin separates.

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md) · [`DoublePinTrackOptions`](DoublePinTrackOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L142`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/articulated-track.ts#L142)

<!-- END GENERATED -->
