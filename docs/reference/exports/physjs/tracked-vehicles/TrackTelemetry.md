[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackTelemetry

# TrackTelemetry

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tracks.ts:142`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/tracks.ts#L142)

**Usage**

```ts
interface TrackTelemetry
```

Measurements from one track.

## Import

```ts
import type { TrackTelemetry } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackTelemetry
```

## Public Members

<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-drivetorque"></a>
- `readonly driveTorque: number` — *Unverified: no doc comment*
<a id="member-braketorque"></a>
- `readonly brakeTorque: number` — Signed torque actually applied by the brakes.
<a id="member-traction"></a>
- `readonly traction: number` — *Unverified: no doc comment*
<a id="member-normalload"></a>
- `readonly normalLoad: number` — *Unverified: no doc comment*
<a id="member-contacts"></a>
- `readonly contacts: readonly TrackContact[]` — *Unverified: no doc comment*
<a id="member-distance"></a>
- `distance: number` — Signed total belt travel in metres. Positive moves the lower run rearward.
<a id="member-angularvelocity"></a>
- `angularVelocity: number` — Signed sprocket speed in rad/s.

## See Also

[`applyTrackedVehicle`](applyTrackedVehicle.md) · [`createTrackedVehicle`](createTrackedVehicle.md) · [`TrackContact`](TrackContact.md) · [`TrackedVehicle`](TrackedVehicle.md) · [`TrackedVehicleInput`](TrackedVehicleInput.md) · [`TrackedVehicleOptions`](TrackedVehicleOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tracks.ts#L142`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/tracks.ts#L142)

<!-- END GENERATED -->
