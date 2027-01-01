[PhysJS Reference](../../index.md) / [Vehicles](index.md) / getVehicleAntiRollState

# getVehicleAntiRollState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:559`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-suspension.ts#L559)

**Usage**

```ts
getVehicleAntiRollState(world, vehicle)
```

Read the installed axle bars once each, with world reactions and energy.

## Import

```ts
import { getVehicleAntiRollState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getVehicleAntiRollState(world: World, vehicle: Vehicle): VehicleAxles<VehicleAntiRollState>
```

## See Also

[`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`detachVehicleSuspension`](detachVehicleSuspension.md) · [`getVehicleSteeringState`](getVehicleSteeringState.md) · [`getVehicleSuspensionState`](getVehicleSuspensionState.md) · [`setVehicleEnabled`](setVehicleEnabled.md) · [`setVehicleSteering`](setVehicleSteering.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-suspension.ts#L559`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-suspension.ts#L559)

<!-- END GENERATED -->
