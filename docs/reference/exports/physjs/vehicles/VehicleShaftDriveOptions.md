[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleShaftDriveOptions

# VehicleShaftDriveOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-shafts.ts:47`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/vehicle-shafts.ts#L47)

**Usage**

```ts
interface VehicleShaftDriveOptions
```

Optional crank, turbine, stepped transmission and open differentials. All engine and transmission speeds below use rad/s. Vehicle torqueCurve still uses rpm.

## Import

```ts
import type { VehicleShaftDriveOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleShaftDriveOptions
```

## Public Members

<a id="member-initialspeed"></a>
- `readonly initialSpeed: number` — *Unverified: no doc comment*
<a id="member-housingfeedback"></a>
- `readonly housingFeedback?: boolean` — Couple housing acceleration back into rotor rates. Requires spinTransport and chassis-mounted bearings.
<a id="member-turbineinertia"></a>
- `readonly turbineInertia: number` — Turbine and output shaft inertia, kg m². The output includes reflected idlers.
<a id="member-outputinertia"></a>
- `readonly outputInertia: number` — *Unverified: no doc comment*
<a id="member-driveline"></a>
- `readonly driveline?: ShaftDrivelineOptions` — Longitudinal shafts, transverse carriers, optional half-shafts and selectable locks.
<a id="member-axleinertia"></a>
- `readonly axleInertia?: number` — Each axle carrier inertia in AWD without driveline. Omit for front or rear drive.
<a id="member-losscurve"></a>
- `readonly lossCurve?: readonly NumericInput[]` — Engine braking map [rad/s, nonpositive N m].
<a id="member-governor"></a>
- `readonly governor?: { readonly starterTorque: number; readonly starterSpeed: number; readonly fireSpeed: number; readonly stallSpeed: number; readonly idleSpeed: number; readonly idleGain: number; readonly responseTime: number; readonly cutoffSpeed?: number; }` — *Unverified: no doc comment*
<a id="member-converter"></a>
- `readonly converter: TorqueConverterMap` — *Unverified: no doc comment*
<a id="member-oilcirculation"></a>
- `readonly oilCirculation?: OilCirculation` — Optional common oil circuit connecting the converter to the wet gearbox.
<a id="member-gearbox"></a>
- `readonly gearbox: Omit<ShaftGearboxDescriptor<string>, "gears" | "reverseRatio" | "id" | "ports">` — The gearbox uses the vehicle's forward, reverse and final reductions.
<a id="member-lockuptorque"></a>
- `readonly lockupTorque?: number` — Maximum converter bypass clutch capacity at full command, N m.
<a id="member-limitedsliptorque"></a>
- `readonly limitedSlipTorque?: number` — Cross-axle clutch capacity per driven axle, N m. Omit for an open differential.

## See Also

[`VehicleShaftDrive`](VehicleShaftDrive.md) · [`VehicleShaftDriveState`](VehicleShaftDriveState.md) · [`VehicleShaftTelemetry`](VehicleShaftTelemetry.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-shafts.ts#L47`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/vehicle-shafts.ts#L47)

<!-- END GENERATED -->
