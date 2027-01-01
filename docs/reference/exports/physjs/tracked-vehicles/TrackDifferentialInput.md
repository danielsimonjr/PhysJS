[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackDifferentialInput

# TrackDifferentialInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-differential.ts:12`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/track-differential.ts#L12)

**Usage**

```ts
interface TrackDifferentialInput
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TrackDifferentialInput } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackDifferentialInput
```

## Public Members

<a id="member-maxbias"></a>
- `readonly maxBias: number` — *Unverified: no doc comment*
<a id="member-leftspeed"></a>
- `readonly leftSpeed: number` — Entering left and right sprocket velocities in rad/s, forward positive.
<a id="member-rightspeed"></a>
- `readonly rightSpeed: number` — *Unverified: no doc comment*
<a id="member-torque"></a>
- `readonly torque: number` — Signed combined drive torque, N m.
<a id="member-steering"></a>
- `readonly steering: number` — Positive toward +X, reducing right torque.
<a id="member-gyration"></a>
- `readonly gyration?: boolean` — Reverse the inner side above half steering.

## See Also

[`trackDifferential`](trackDifferential.md) · [`TrackDifferentialTelemetry`](TrackDifferentialTelemetry.md) · [`TrackDrivelineOptions`](TrackDrivelineOptions.md) · [`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`applyTrackDrive`](applyTrackDrive.md) · [`applyTrackedVehicle`](applyTrackedVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-differential.ts#L12`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/track-differential.ts#L12)

<!-- END GENERATED -->
