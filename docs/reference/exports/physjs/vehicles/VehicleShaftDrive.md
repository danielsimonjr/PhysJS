[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleShaftDrive

# VehicleShaftDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-shafts.ts:106`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-shafts.ts#L106)

**Usage**

```ts
interface VehicleShaftDrive
```

Internal mechanism owned by a vehicle. Read and replace state via getVehicleState and setVehicleState.

## Import

```ts
import type { VehicleShaftDrive } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleShaftDrive
```

## Public Members

<a id="member-options"></a>
- `readonly options: VehicleShaftDriveOptions` — *Unverified: no doc comment*
<a id="member-inertias"></a>
- `readonly inertias: readonly number[]` — *Unverified: no doc comment*
<a id="member-longitudinalcount"></a>
- `readonly longitudinalCount?: number` — Number of longitudinal rotor inertias preceding the transverse carriers.

## See Also

[`VehicleShaftDriveOptions`](VehicleShaftDriveOptions.md) · [`VehicleShaftDriveState`](VehicleShaftDriveState.md) · [`VehicleShaftTelemetry`](VehicleShaftTelemetry.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-shafts.ts#L106`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-shafts.ts#L106)

<!-- END GENERATED -->
