[PhysJS Reference](../../index.md) / [Vehicles](index.md) / createVehicle

# createVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:452`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/vehicle.ts#L452)

**Usage**

```ts
createVehicle(world, chassis, options)
```

Validate and detach an authored driveline and suspension from its input data.

## Import

```ts
import { createVehicle } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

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
- Source [`functions/src/vehicle.ts#L452`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/vehicle.ts#L452)

<!-- END GENERATED -->
