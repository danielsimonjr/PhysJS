[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleOptions

# VehicleOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:230`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/vehicle.ts#L230)

**Usage**

```ts
interface VehicleOptions
```

Multi-axle wheeled vehicle configuration (2 or more axles), local forward +Z and up +Y.

## Import

```ts
import type { VehicleOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleOptions
```

## Public Members

<a id="member-wheelbase"></a>
- `readonly wheelbase: number` — *Unverified: no doc comment*
<a id="member-track"></a>
- `readonly track: number` — *Unverified: no doc comment*
<a id="member-axles"></a>
- `readonly axles?: readonly VehicleAxleOptions[]` — Optional N-axle layout (2+ axles, 6x6, 8x8, etc.) overriding the 2-axle rectangular footprint.
<a id="member-rearsteerratio"></a>
- `readonly rearSteerRatio?: number` — Rear-axle steering gain for 2-axle 4WS (-1 counter-steer, +1 parallel, 0 default). Mutually exclusive with axles.
<a id="member-steeringmode"></a>
- `readonly steeringMode?: VehicleSteeringMode` — Multi-axle steering mode ('ackermann' default, 'counter' or 'crab').
<a id="member-steeringcenterz"></a>
- `readonly steeringCenterZ?: number` — Optional explicit longitudinal turn center Z_icr (m) in chassis local +Z for multi-axle Ackermann.
<a id="member-rockerbogie"></a>
- `readonly rockerBogie?: VehicleRockerBogieOptions` — Physical 6-wheel rocker-bogie rover suspension with differential bar. Requires 3 axles and excludes suspension/shaftDrive.
<a id="member-anchory"></a>
- `readonly anchorY: number` — Height of the suspension mounts relative to the chassis origin.
<a id="member-radius"></a>
- `readonly radius: number` — *Unverified: no doc comment*
<a id="member-restlength"></a>
- `readonly restLength: number` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-friction"></a>
- `readonly friction: number` — *Unverified: no doc comment*
<a id="member-cornering"></a>
- `readonly cornering: number` — *Unverified: no doc comment*
<a id="member-tire"></a>
- `readonly tire?: TireModel` — Configure a combined-slip model and independent wheel state.
<a id="member-soilshear"></a>
- `readonly soilShear?: SoilContactShear` — Alternate tread shear law when the vehicle drives on deformable soil.
<a id="member-mixedterrain"></a>
- `readonly mixedTerrain?: boolean` — Split tire support between exposed pavement and soil. Requires suspension and tread strips.
<a id="member-tirecontact"></a>
- `readonly tireContact?: "ray" | "singlePoint" | "envelope" | "fourPoint"` — TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala terrain sampling. Single-point, four-point and envelope methods use a +Y-up terrain. Default ray.
<a id="member-treadstrips"></a>
- `readonly treadStrips?: number` — Equal-width lateral tread elements (1–64). Requires envelope contact and explicit integration.
<a id="member-tireintegration"></a>
- `readonly tireIntegration?: "explicit" | "implicit"` — TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala slip and rolling moment. PAC02 and Chrono Fiala use entering speeds. Other tread models default to implicit.
<a id="member-spindletorque"></a>
- `readonly spindleTorque?: "effectiveRadius" | "contactMoment"` — Wheel torque from the effective radius (default) or the projected hub moment of a single disc with explicit tire integration.
<a id="member-suspension"></a>
- `readonly suspension?: VehicleSuspensionOptions` — Optional physical wheel carriers. Without these, suspension is massless.
<a id="member-camber"></a>
- `readonly camber?: readonly number[]` — Per-wheel spindle tilt in radians, positive toward local +Y. Requires TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala width.
<a id="member-frictionrule"></a>
- `readonly frictionRule?: "geometricMean" | "average" | "min" | "multiply" | "max"` — Optional tire/road friction mixing for the inertial model.
<a id="member-wheelinertia"></a>
- `readonly wheelInertia?: number` — Inertia of each wheel (kg m²), required with tire.
<a id="member-drivetraininertia"></a>
- `readonly drivetrainInertia?: number` — Input-shaft inertia in kg m². With shaftDrive this is the positive crank inertia.
<a id="member-automatic"></a>
- `readonly automatic?: AutomaticTransmissionOptions` — Optional two-map engine, stepped automatic or CVT and physical flywheel. Requires wheel inertia.
<a id="member-shaftdrive"></a>
- `readonly shaftDrive?: VehicleShaftDriveOptions` — Physical engine, converter, shifts and differentials. Requires explicit TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala.
<a id="member-spintransport"></a>
- `readonly spinTransport?: boolean` — Apply the vector reaction due to steering, carrier and chassis rotation.
<a id="member-maxsteer"></a>
- `readonly maxSteer: number` — Centre steering limit in radians. With a rack this sets full-scale mean yaw at assembly.
<a id="member-maxbraketorque"></a>
- `readonly maxBrakeTorque: number` — Combined torque of all four service brakes in N m.
<a id="member-frontbrake"></a>
- `readonly frontBrake: number` — Front axle fractions, each in [0,1].
<a id="member-frontdrive"></a>
- `readonly frontDrive: number` — *Unverified: no doc comment*
<a id="member-torquecurve"></a>
- `readonly torqueCurve: readonly (readonly number[])[]` — Ordered pairs of shaft rpm and full-throttle torque in N m.
<a id="member-gears"></a>
- `readonly gears: readonly number[]` — *Unverified: no doc comment*
<a id="member-reverseratio"></a>
- `readonly reverseRatio: number` — *Unverified: no doc comment*
<a id="member-finaldrive"></a>
- `readonly finalDrive: number` — *Unverified: no doc comment*
<a id="member-efficiency"></a>
- `readonly efficiency: number` — *Unverified: no doc comment*

## See Also

[`applyVehicle`](applyVehicle.md) · [`createVehicle`](createVehicle.md) · [`CVTVehicleOptions`](CVTVehicleOptions.md) · [`getVehicleState`](getVehicleState.md) · [`MultiAxleVehicleOptions`](MultiAxleVehicleOptions.md) · [`setVehicleState`](setVehicleState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L230`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/vehicle.ts#L230)

<!-- END GENERATED -->
