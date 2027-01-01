[PhysJS Reference](../../index.md) / [Vehicles](index.md) / applyVehicle

# applyVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:1646`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle.ts#L1646)

**Usage**

```ts
applyVehicle(world, vehicle, input, dt, soil)
```

Apply suspension, drive, steering and braking loads once before each fixed step. Supplying soil advances one four-wheel batch. Set mixedTerrain to include exposed road supports.

## Import

```ts
import { applyVehicle } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyVehicle(world: World, vehicle: Vehicle, input: VehicleInput, dt: number, soil?: Soil): VehicleTelemetry
```

## See Also

[`createVehicle`](createVehicle.md) · [`CVTVehicleOptions`](CVTVehicleOptions.md) · [`getVehicleState`](getVehicleState.md) · [`MultiAxleVehicleOptions`](MultiAxleVehicleOptions.md) · [`setVehicleState`](setVehicleState.md) · [`Vehicle`](Vehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L1646`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle.ts#L1646)

<!-- END GENERATED -->
