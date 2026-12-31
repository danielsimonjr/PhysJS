[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2VehicleInput

# ros2VehicleInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/chrono.ts:139`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/ros2/chrono.ts#L139)

**Usage**

```ts
ros2VehicleInput(data, gear, clutch)
```

Chrono 10's ROS driver handler reads steering, throttle and braking. The application selects the gear.

## Import

```ts
import { ros2VehicleInput } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ros2VehicleInput(data: Uint8Array, gear: VehicleInput["gear"], clutch?: "omit" | "engagement" | "pedal"): VehicleInput
```

## See Also

[`readRos2DriverInputs`](readRos2DriverInputs.md) · [`ros2ActuatorState`](ros2ActuatorState.md) · [`Ros2BodyAcceleration`](Ros2BodyAcceleration.md) · [`ros2BodyState`](ros2BodyState.md) · [`ros2CraneState`](ros2CraneState.md) · [`ros2DriverInputs`](ros2DriverInputs.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/chrono.ts#L139`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/ros2/chrono.ts#L139)

<!-- END GENERATED -->
