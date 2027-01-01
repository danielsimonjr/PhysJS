[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleState

# VehicleState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:401`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle.ts#L401)

**Usage**

```ts
interface VehicleState
```

A detached, JSON-serializable controller checkpoint. Save alongside the world snapshot.

## Import

```ts
import type { VehicleState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleState
```

## Public Members

<a id="member-powertrain"></a>
- `readonly powertrain?: PowertrainState` — Previous map exchange and optional flywheel and clutch state.
<a id="member-shaftdrive"></a>
- `readonly shaftDrive?: VehicleShaftDriveState` — *Unverified: no doc comment*
<a id="member-spinaxes"></a>
- `readonly spinAxes?: readonly number[]` — Four wheel axes followed by transverse and optional longitudinal drive axes, flat xyz triples.
<a id="member-wheelspeeds"></a>
- `readonly wheelSpeeds: readonly number[]` — *Unverified: no doc comment*
<a id="member-wheelangles"></a>
- `readonly wheelAngles: readonly number[]` — *Unverified: no doc comment*
<a id="member-bristles"></a>
- `readonly bristles?: readonly number[]` — TMeasy, TMsimple, PAC89 and PAC02. One longitudinal/lateral displacement pair (m) per wheel and strip, wheel first.
<a id="member-relaxedslip"></a>
- `readonly relaxedSlip?: readonly number[]` — Transient PAC02 only. Ratio and angle (rad) per wheel and strip in bristle order.

## See Also

[`applyVehicle`](applyVehicle.md) · [`createVehicle`](createVehicle.md) · [`CVTVehicleOptions`](CVTVehicleOptions.md) · [`getVehicleState`](getVehicleState.md) · [`MultiAxleVehicleOptions`](MultiAxleVehicleOptions.md) · [`setVehicleState`](setVehicleState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L401`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle.ts#L401)

<!-- END GENERATED -->
