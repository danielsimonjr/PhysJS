[PhysJS Reference](../../index.md) / [Vehicles](index.md) / Vehicle

# Vehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:298`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle.ts#L298)

**Usage**

```ts
interface Vehicle
```

Vehicle model and its current state.

## Import

```ts
import type { Vehicle } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Vehicle
```

## Public Members

<a id="member-chassis"></a>
- `readonly chassis: BodyHandle` — *Unverified: no doc comment*
<a id="member-options"></a>
- `readonly options: VehicleOptions` — *Unverified: no doc comment*
<a id="member-powertrain"></a>
- `readonly powertrain?: MappedPowertrain` — Present for a vehicle with a mapped engine and automatic transmission.
<a id="member-shaftdrive"></a>
- `readonly shaftDrive?: VehicleShaftDrive` — *Unverified: no doc comment*
<a id="member-struts"></a>
- `readonly struts?: readonly VehicleStrut[]` — Present for a vehicle with physical suspension. Wheel order follows telemetry.
<a id="member-rockerbogie"></a>
- `readonly rockerBogie?: VehicleRockerBogie` — Present for a 6-wheel rover with physical rocker-bogie linkage and differential bar.
<a id="member-rack"></a>
- `readonly rack?: VehicleSteeringRack` — The front rack, when physical steering is enabled.
<a id="member-state"></a>
- `readonly state?: { readonly wheelSpeeds: Float64Array; readonly wheelAngles: Float64Array; readonly bristles?: Float64Array; readonly relaxedSlip?: Float64Array; readonly spinAxes?: Float64Array; }` — Present only when an inertial tire model was selected.

## See Also

[`applyVehicle`](applyVehicle.md) · [`createVehicle`](createVehicle.md) · [`CVTVehicleOptions`](CVTVehicleOptions.md) · [`getVehicleState`](getVehicleState.md) · [`MultiAxleVehicleOptions`](MultiAxleVehicleOptions.md) · [`setVehicleState`](setVehicleState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L298`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle.ts#L298)

<!-- END GENERATED -->
