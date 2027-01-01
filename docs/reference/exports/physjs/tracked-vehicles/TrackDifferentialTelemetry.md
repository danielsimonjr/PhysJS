[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackDifferentialTelemetry

# TrackDifferentialTelemetry

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-differential.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/track-differential.ts#L25)

**Usage**

```ts
interface TrackDifferentialTelemetry
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TrackDifferentialTelemetry } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackDifferentialTelemetry
```

## Public Members

<a id="member-speed"></a>
- `readonly speed: number` — Signed mean of the entering sprocket speeds, rad/s.
<a id="member-bias"></a>
- `readonly bias: number` — Speed-dependent torque ratio before steering.
<a id="member-inputtorque"></a>
- `readonly inputTorque: number` — Input and post-steering output torques, N m.
<a id="member-lefttorque"></a>
- `readonly leftTorque: number` — *Unverified: no doc comment*
<a id="member-righttorque"></a>
- `readonly rightTorque: number` — *Unverified: no doc comment*
<a id="member-inputpower"></a>
- `readonly inputPower: number` — Instantaneous powers in W at the entering velocities. Steering can add or remove work.
<a id="member-outputpower"></a>
- `readonly outputPower: number` — *Unverified: no doc comment*

## See Also

[`trackDifferential`](trackDifferential.md) · [`TrackDifferentialInput`](TrackDifferentialInput.md) · [`TrackDrivelineOptions`](TrackDrivelineOptions.md) · [`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`applyTrackDrive`](applyTrackDrive.md) · [`applyTrackedVehicle`](applyTrackedVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-differential.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/track-differential.ts#L25)

<!-- END GENERATED -->
