[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackedVehicleOptions

# TrackedVehicleOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tracks.ts:44`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tracks.ts#L44)

**Usage**

```ts
interface TrackedVehicleOptions
```

Two parallel tracks in chassis coordinates, +Y up and +Z forward.

## Import

```ts
import type { TrackedVehicleOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackedVehicleOptions
```

## Public Members

<a id="member-track"></a>
- `readonly track: number` — Separation of left and right centrelines in metres.
<a id="member-wheelbase"></a>
- `readonly wheelbase: number` — Length of each straight run between equal end sprockets.
<a id="member-anchory"></a>
- `readonly anchorY: number` — *Unverified: no doc comment*
<a id="member-radius"></a>
- `readonly radius: number` — *Unverified: no doc comment*
<a id="member-width"></a>
- `readonly width: number` — *Unverified: no doc comment*
<a id="member-shoecount"></a>
- `readonly shoeCount: number` — Number of equal-pitch shoes around one complete loop.
<a id="member-restlength"></a>
- `readonly restLength: number` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — Stiffness and damping of one complete side in N/m and N s/m.
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-friction"></a>
- `readonly friction: number` — *Unverified: no doc comment*
<a id="member-frictionrule"></a>
- `readonly frictionRule?: "average" | "geometricMean" | "max" | "min" | "multiply"` — Optional rule combining track friction with rigid surface friction.
<a id="member-longitudinal"></a>
- `readonly longitudinal: number` — Longitudinal and lateral resistance per side, in N s/m of slip.
<a id="member-lateral"></a>
- `readonly lateral: number` — *Unverified: no doc comment*
<a id="member-inertia"></a>
- `readonly inertia: number` — Equivalent inertia of each belt and driveline at the sprocket, kg m².
<a id="member-maxdrivetorque"></a>
- `readonly maxDriveTorque: number` — Per-side drive rating. A mapped powertrain supplies torque independently of this rating.
<a id="member-driveline"></a>
- `readonly driveline?: TrackDrivelineOptions` — Optional shared limited-slip differential in place of independent drive commands.
<a id="member-maxbraketorque"></a>
- `readonly maxBrakeTorque: number` — *Unverified: no doc comment*

## See Also

[`applyTrackedVehicle`](applyTrackedVehicle.md) · [`createTrackedVehicle`](createTrackedVehicle.md) · [`TrackContact`](TrackContact.md) · [`TrackedVehicle`](TrackedVehicle.md) · [`TrackedVehicleInput`](TrackedVehicleInput.md) · [`TrackedVehicleTelemetry`](TrackedVehicleTelemetry.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tracks.ts#L44`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tracks.ts#L44)

<!-- END GENERATED -->
