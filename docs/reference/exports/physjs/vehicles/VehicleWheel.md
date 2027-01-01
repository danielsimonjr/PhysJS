[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleWheel

# VehicleWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:342`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle.ts#L342)

**Usage**

```ts
interface VehicleWheel
```

Wheel attached to a vehicle.

## Import

```ts
import type { VehicleWheel } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleWheel
```

## Public Members

<a id="member-anchor"></a>
- `readonly anchor: readonly number[]` — *Unverified: no doc comment*
<a id="member-steering"></a>
- `readonly steering: number` — Entering wheel heading relative to the chassis in radians.
<a id="member-roadsteeringtorque"></a>
- `readonly roadSteeringTorque?: number` — Signed road contact moment about an optional physical kingpin, N m.
<a id="member-speed"></a>
- `readonly speed: number` — Estimated signed speed at the tyre in m/s relative to the world.
<a id="member-drivetorque"></a>
- `readonly driveTorque: number` — Drive torque reaching the wheel in N m, after any flexible half-shaft.
<a id="member-contact"></a>
- `readonly contact: WheelContact | undefined` — *Unverified: no doc comment*
<a id="member-angularspeed"></a>
- `readonly angularSpeed?: number` — End-of-step spin rate and unwrapped angle, rad/s and rad.
<a id="member-angle"></a>
- `readonly angle?: number` — *Unverified: no doc comment*
<a id="member-braketorque"></a>
- `readonly brakeTorque?: number` — Service torque directly at the wheel in N m. Zero for an inboard brake.
<a id="member-rollingtorque"></a>
- `readonly rollingTorque?: number` — Signed rolling resistance torque in N m.
<a id="member-tire"></a>
- `readonly tire?: TireForces` — Absent while airborne and in the default ideal rolling model.
<a id="member-combined"></a>
- `readonly combined?: { readonly force: readonly number[]; readonly moment: readonly number[]; readonly axleTorque: number; }` — Total external force and hub moment from both surfaces in mixed terrain mode.
<a id="member-soil"></a>
- `readonly soil?: SoilContact` — Wrench about the wheel hub when a deformable terrain is supplied.
<a id="member-soiltorque"></a>
- `readonly soilTorque?: number` — Signed component of the soil moment about the positive spin axis, in N m.
<a id="member-spindle"></a>
- `readonly spindle?: { readonly moment: readonly number[]; readonly axleTorque: number; }` — Road couple about the hub in world axes and its signed projection on the positive spin axis, in N m. Present for loaded contactMoment discs.
<a id="member-envelope"></a>
- `readonly envelope?: TireEnvelopeContact` — Sampled profile and load shares when using envelope contact.
<a id="member-fourpoint"></a>
- `readonly fourPoint?: TireFourPointContact` — Contributing four-point probes and final patch while loaded.
<a id="member-singlepoint"></a>
- `readonly singlePoint?: TireSinglePointContact` — Disc bottom and final projected contact when using single-point contact.
<a id="member-tread"></a>
- `readonly tread?: VehicleTreadState` — Per-strip envelope samples, loads and their hub moment for a width-resolved tread.

## See Also

[`applyVehicle`](applyVehicle.md) · [`createVehicle`](createVehicle.md) · [`CVTVehicleOptions`](CVTVehicleOptions.md) · [`getVehicleState`](getVehicleState.md) · [`MultiAxleVehicleOptions`](MultiAxleVehicleOptions.md) · [`setVehicleState`](setVehicleState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L342`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle.ts#L342)

<!-- END GENERATED -->
