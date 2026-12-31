[PhysJS Reference](../../index.md) / [Vehicles](index.md) / getVehicleAntiRollState

# getVehicleAntiRollState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:537`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/vehicle-suspension.ts#L537)

**Usage**

```ts
getVehicleAntiRollState(world, vehicle)
```

Read the installed axle bars once each, with world reactions and energy.

## Import

```ts
import { getVehicleAntiRollState } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function getVehicleAntiRollState(world: World, vehicle: Vehicle): VehicleAxles<VehicleAntiRollState>
```

## See Also

[`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`detachVehicleSuspension`](detachVehicleSuspension.md) · [`getVehicleSteeringState`](getVehicleSteeringState.md) · [`getVehicleSuspensionState`](getVehicleSuspensionState.md) · [`setVehicleEnabled`](setVehicleEnabled.md) · [`setVehicleSteering`](setVehicleSteering.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-suspension.ts#L537`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/vehicle-suspension.ts#L537)

<!-- END GENERATED -->
