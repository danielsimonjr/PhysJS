[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackedVehicleInput

# TrackedVehicleInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tracks.ts:74`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tracks.ts#L74)

**Usage**

```ts
interface TrackedVehicleInput
```

Inputs for driving a tracked vehicle.

## Import

```ts
import type { TrackedVehicleInput } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackedVehicleInput
```

## Public Members

<a id="member-throttle"></a>
- `readonly throttle: number` — Signed drive in [-1,1], or mapped engine throttle in [0,1].
<a id="member-steering"></a>
- `readonly steering: number` — Signed differential command in [-1,1]. Positive turns toward +X.
<a id="member-gyration"></a>
- `readonly gyration?: boolean` — With a shared driveline, reverse inner torque beyond half steering.
<a id="member-gear"></a>
- `readonly gear?: number | "auto"` — Mapped powertrain only. Defaults to automatic forward.
<a id="member-brake"></a>
- `readonly brake?: number` — Common and additional left/right brake fractions, each in [0,1].
<a id="member-leftbrake"></a>
- `readonly leftBrake?: number` — *Unverified: no doc comment*
<a id="member-rightbrake"></a>
- `readonly rightBrake?: number` — *Unverified: no doc comment*

## See Also

[`applyTrackedVehicle`](applyTrackedVehicle.md) · [`createTrackedVehicle`](createTrackedVehicle.md) · [`TrackContact`](TrackContact.md) · [`TrackedVehicle`](TrackedVehicle.md) · [`TrackedVehicleOptions`](TrackedVehicleOptions.md) · [`TrackedVehicleTelemetry`](TrackedVehicleTelemetry.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tracks.ts#L74`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tracks.ts#L74)

<!-- END GENERATED -->
