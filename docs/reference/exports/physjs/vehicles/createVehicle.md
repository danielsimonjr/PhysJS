[PhysJS Reference](../../index.md) / [Vehicles](index.md) / createVehicle

# createVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:452`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle.ts#L452)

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
function createVehicle(world: World, chassis: BodyHandle, options: VehicleOptions | CVTVehicleOptions): Vehicle
function createVehicle(world: World, chassis: BodyHandle, options: VehicleOptions): Vehicle
```

## See Also

[`applyVehicle`](applyVehicle.md) · [`CVTVehicleOptions`](CVTVehicleOptions.md) · [`getVehicleState`](getVehicleState.md) · [`setVehicleState`](setVehicleState.md) · [`Vehicle`](Vehicle.md) · [`VehicleInput`](VehicleInput.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L452`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle.ts#L452)

<!-- END GENERATED -->
