[PhysJS Reference](../../index.md) / [Vehicles](index.md) / applyVehicle

# applyVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:1471`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/vehicle.ts#L1471)

**Usage**

```ts
applyVehicle(world, vehicle, input, dt, soil)
```

Apply suspension, drive, steering and braking loads once before each fixed step. Supplying soil advances one four-wheel batch. Set mixedTerrain to include exposed road supports.

## Import

```ts
import { applyVehicle } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function applyVehicle(world: World, vehicle: Vehicle, input: VehicleInput, dt: number, soil?: Soil): VehicleTelemetry
```

## See Also

[`createVehicle`](createVehicle.md) · [`CVTVehicleOptions`](CVTVehicleOptions.md) · [`getVehicleState`](getVehicleState.md) · [`setVehicleState`](setVehicleState.md) · [`Vehicle`](Vehicle.md) · [`VehicleInput`](VehicleInput.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L1471`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/vehicle.ts#L1471)

<!-- END GENERATED -->
