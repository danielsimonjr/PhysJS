[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleShaftDriveState

# VehicleShaftDriveState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-shafts.ts:73`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-shafts.ts#L73)

**Usage**

```ts
interface VehicleShaftDriveState
```

Complete integration memory except the four wheel states, held by VehicleState.

## Import

```ts
import type { VehicleShaftDriveState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleShaftDriveState
```

## Public Members

<a id="member-time"></a>
- `readonly time: number` — *Unverified: no doc comment*
<a id="member-angles"></a>
- `readonly angles: readonly number[]` — Crank, turbine, output, then any branch shafts, flexible driven rotors, driven carriers and half-shaft inner rotors.
<a id="member-speeds"></a>
- `readonly speeds: readonly number[]` — *Unverified: no doc comment*
<a id="member-running"></a>
- `readonly running: boolean` — *Unverified: no doc comment*
<a id="member-opening"></a>
- `readonly opening: number` — *Unverified: no doc comment*
<a id="member-selector"></a>
- `readonly selector: ShaftGearSelector` — *Unverified: no doc comment*
<a id="member-gearbox"></a>
- `readonly gearbox: readonly number[]` — Gear, target, phase index, seconds, nominal capacity, shift count and slip work. With thermal packs, applied capacity then three energies per gear in pack order.
<a id="member-oil"></a>
- `readonly oil?: readonly number[]` — Stored energy, fluid work, cooler loss and signed transfer to plates in J.

## See Also

[`VehicleShaftDrive`](VehicleShaftDrive.md) · [`VehicleShaftDriveOptions`](VehicleShaftDriveOptions.md) · [`VehicleShaftTelemetry`](VehicleShaftTelemetry.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-shafts.ts#L73`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-shafts.ts#L73)

<!-- END GENERATED -->
