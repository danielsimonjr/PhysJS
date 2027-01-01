[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackedVehicle

# TrackedVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tracks.ts:99`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tracks.ts#L99)

**Usage**

```ts
interface TrackedVehicle
```

Vehicle with a track on each side.

## Import

```ts
import type { TrackedVehicle } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackedVehicle
```

## Public Members

<a id="member-chassis"></a>
- `readonly chassis: BodyHandle` — *Unverified: no doc comment*
<a id="member-options"></a>
- `readonly options: TrackedVehicleOptions` — *Unverified: no doc comment*
<a id="member-pitch"></a>
- `readonly pitch: number` — *Unverified: no doc comment*
<a id="member-looplength"></a>
- `readonly loopLength: number` — *Unverified: no doc comment*
<a id="member-left"></a>
- `readonly left: TrackState` — *Unverified: no doc comment*
<a id="member-right"></a>
- `readonly right: TrackState` — *Unverified: no doc comment*
<a id="member-powertrain"></a>
- `readonly powertrain?: MappedPowertrain & { feedbackSpeed: number; }` — Last sampled mean sprocket speed in rad/s and the mapped transmission history.
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*

## See Also

[`applyTrackedVehicle`](applyTrackedVehicle.md) · [`createTrackedVehicle`](createTrackedVehicle.md) · [`TrackContact`](TrackContact.md) · [`TrackedVehicleInput`](TrackedVehicleInput.md) · [`TrackedVehicleOptions`](TrackedVehicleOptions.md) · [`TrackedVehicleTelemetry`](TrackedVehicleTelemetry.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tracks.ts#L99`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tracks.ts#L99)

<!-- END GENERATED -->
