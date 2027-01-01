[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleTreadState

# VehicleTreadState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-tread.ts:32`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle-tread.ts#L32)

**Usage**

```ts
interface VehicleTreadState
```

Width-resolved wheel load. Strips absent from the array carry no load.

## Import

```ts
import type { VehicleTreadState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleTreadState
```

## Public Members

<a id="member-center"></a>
- `readonly center: readonly number[]` — *Unverified: no doc comment*
<a id="member-strips"></a>
- `readonly strips: readonly VehicleTreadStrip[]` — *Unverified: no doc comment*
<a id="member-moment"></a>
- `readonly moment: readonly number[]` — Total moment of contact forces and couples about the hub in world axes (N m).
<a id="member-axletorque"></a>
- `readonly axleTorque: number` — Torque on the scalar wheel spin from longitudinal slip and rolling resistance (N m).
<a id="member-meandepth"></a>
- `readonly meanDepth: number` — Width-averaged deflection in metres, including zero for unloaded strips.

## See Also

[`VehicleTreadStrip`](VehicleTreadStrip.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`AxleHalfShafts`](AxleHalfShafts.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-tread.ts#L32`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle-tread.ts#L32)

<!-- END GENERATED -->
