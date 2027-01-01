[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleAxleOptions

# VehicleAxleOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-multi-axle.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle-multi-axle.ts#L10)

**Usage**

```ts
interface VehicleAxleOptions
```

Configuration of one left/right wheel axle in chassis coordinates (+Z forward, +Y up).

## Import

```ts
import type { VehicleAxleOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleAxleOptions
```

## Public Members

<a id="member-z"></a>
- `readonly z: number` — Longitudinal station in chassis local +Z, m.
<a id="member-track"></a>
- `readonly track?: number` — Left-to-right wheel centre distance, m. Defaults to vehicle.track.
<a id="member-anchory"></a>
- `readonly anchorY?: number` — Suspension mount height relative to chassis origin, m. Defaults to vehicle.anchorY.
<a id="member-radius"></a>
- `readonly radius?: number` — Wheel radius, m. Defaults to vehicle.radius.
<a id="member-restlength"></a>
- `readonly restLength?: number` — Suspension free length, m. Defaults to vehicle.restLength.
<a id="member-stiffness"></a>
- `readonly stiffness?: number` — Suspension or radial spring stiffness, N/m. Defaults to vehicle.stiffness.
<a id="member-damping"></a>
- `readonly damping?: number` — Suspension or radial damping, N s/m. Defaults to vehicle.damping.
<a id="member-steerratio"></a>
- `readonly steerRatio?: number` — Steering gain relative to maxSteer (+1 front, 0 unsteered, -1 counter-steer rear). Defaults to 0.
<a id="member-drive"></a>
- `readonly drive?: number` — Nonnegative drive torque split weight (normalized across axles). Defaults to equal split.
<a id="member-brake"></a>
- `readonly brake?: number` — Nonnegative brake torque split weight (normalized across axles). Defaults to equal split.
<a id="member-limitedsliptorque"></a>
- `readonly limitedSlipTorque?: number` — Optional cross-axle limited-slip torque cap for inertial tires without shaftDrive, N m.

## See Also

[`VehicleSteeringMode`](VehicleSteeringMode.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`AxleHalfShafts`](AxleHalfShafts.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-multi-axle.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle-multi-axle.ts#L10)

<!-- END GENERATED -->
