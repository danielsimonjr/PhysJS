[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleTelemetry

# VehicleTelemetry

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:386`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle.ts#L386)

**Usage**

```ts
interface VehicleTelemetry
```

Measurements from the vehicle simulation.

## Import

```ts
import type { VehicleTelemetry } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleTelemetry
```

## Public Members

<a id="member-rpm"></a>
- `readonly rpm: number` — *Unverified: no doc comment*
<a id="member-enginetorque"></a>
- `readonly engineTorque: number` — *Unverified: no doc comment*
<a id="member-ratio"></a>
- `readonly ratio: number` — *Unverified: no doc comment*
<a id="member-powertrain"></a>
- `readonly powertrain?: PowertrainTelemetry` — Updated engine and transmission state, including output torque and shift timing.
<a id="member-shaftdrive"></a>
- `readonly shaftDrive?: VehicleShaftTelemetry` — End speeds, shift phase and accepted shaft and chassis reactions.
<a id="member-spintransport"></a>
- `readonly spinTransport?: VehicleSpinTransport` — Additional gyroscopic moments and spin angular momentum in world axes.
<a id="member-wheels"></a>
- `readonly wheels: readonly VehicleWheel[]` — Front -X, front +X, rear -X, rear +X.

## See Also

[`applyVehicle`](applyVehicle.md) · [`createVehicle`](createVehicle.md) · [`CVTVehicleOptions`](CVTVehicleOptions.md) · [`getVehicleState`](getVehicleState.md) · [`MultiAxleVehicleOptions`](MultiAxleVehicleOptions.md) · [`setVehicleState`](setVehicleState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L386`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle.ts#L386)

<!-- END GENERATED -->
