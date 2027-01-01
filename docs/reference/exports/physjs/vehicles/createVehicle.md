[PhysJS Reference](../../index.md) / [Vehicles](index.md) / createVehicle

# createVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:523`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle.ts#L523)

**Usage**

```ts
createVehicle(world, chassis, options)
```

Validate and detach an authored driveline and suspension from its input data.

## Import

```ts
import { createVehicle } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createVehicle(world: World, chassis: BodyHandle, options: VehicleOptions | CVTVehicleOptions | MultiAxleVehicleOptions): Vehicle
function createVehicle(world: World, chassis: BodyHandle, options: VehicleOptions): Vehicle
```

## See Also

[`applyVehicle`](applyVehicle.md) · [`CVTVehicleOptions`](CVTVehicleOptions.md) · [`getVehicleState`](getVehicleState.md) · [`MultiAxleVehicleOptions`](MultiAxleVehicleOptions.md) · [`setVehicleState`](setVehicleState.md) · [`Vehicle`](Vehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L523`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle.ts#L523)

<!-- END GENERATED -->
