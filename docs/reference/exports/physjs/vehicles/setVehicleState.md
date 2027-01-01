[PhysJS Reference](../../index.md) / [Vehicles](index.md) / setVehicleState

# setVehicleState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:430`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle.ts#L430)

**Usage**

```ts
setVehicleState(vehicle, state)
```

Replace all four signed wheel speeds (rad/s) and accumulated angles (rad) atomically.

## Import

```ts
import { setVehicleState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setVehicleState(vehicle: Vehicle, state: VehicleState): void
```

## See Also

[`applyVehicle`](applyVehicle.md) · [`createVehicle`](createVehicle.md) · [`CVTVehicleOptions`](CVTVehicleOptions.md) · [`getVehicleState`](getVehicleState.md) · [`MultiAxleVehicleOptions`](MultiAxleVehicleOptions.md) · [`Vehicle`](Vehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L430`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle.ts#L430)

<!-- END GENERATED -->
