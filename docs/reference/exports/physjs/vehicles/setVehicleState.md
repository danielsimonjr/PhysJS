[PhysJS Reference](../../index.md) / [Vehicles](index.md) / setVehicleState

# setVehicleState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:380`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle.ts#L380)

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

[`applyVehicle`](applyVehicle.md) · [`createVehicle`](createVehicle.md) · [`CVTVehicleOptions`](CVTVehicleOptions.md) · [`getVehicleState`](getVehicleState.md) · [`Vehicle`](Vehicle.md) · [`VehicleInput`](VehicleInput.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L380`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle.ts#L380)

<!-- END GENERATED -->
