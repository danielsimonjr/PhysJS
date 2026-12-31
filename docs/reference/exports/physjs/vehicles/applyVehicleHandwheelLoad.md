[PhysJS Reference](../../index.md) / [Vehicles](index.md) / applyVehicleHandwheelLoad

# applyVehicleHandwheelLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:640`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/vehicle-suspension.ts#L640)

**Usage**

```ts
applyVehicleHandwheelLoad(world, vehicle, load)
```

Load the handwheel relative to the seat for one step. Positive pull (N) acts towards the driver and positive torque (N m) steers right.

## Import

```ts
import { applyVehicleHandwheelLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyVehicleHandwheelLoad(world: World, vehicle: Vehicle, load: { readonly pull?: number; readonly torque?: number; }): void
```

## See Also

[`detachVehicleSuspension`](detachVehicleSuspension.md) · [`getVehicleAntiRollState`](getVehicleAntiRollState.md) · [`getVehicleSteeringState`](getVehicleSteeringState.md) · [`getVehicleSuspensionState`](getVehicleSuspensionState.md) · [`setVehicleEnabled`](setVehicleEnabled.md) · [`setVehicleSteering`](setVehicleSteering.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-suspension.ts#L640`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/vehicle-suspension.ts#L640)

<!-- END GENERATED -->
