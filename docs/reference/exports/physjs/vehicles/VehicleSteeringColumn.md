[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleSteeringColumn

# VehicleSteeringColumn

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-column.ts:75`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-column.ts#L75)

**Usage**

```ts
interface VehicleSteeringColumn
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleSteeringColumn } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleSteeringColumn
```

## Public Members

<a id="member-pinion"></a>
- `readonly pinion: BodyHandle` — *Unverified: no doc comment*
<a id="member-handwheel"></a>
- `readonly handwheel: BodyHandle` — *Unverified: no doc comment*
<a id="member-pinionjoint"></a>
- `readonly pinionJoint: JointHandle` — *Unverified: no doc comment*
<a id="member-driverjoint"></a>
- `readonly driverJoint: JointHandle` — *Unverified: no doc comment*
<a id="member-torsionjoint"></a>
- `readonly torsionJoint: JointHandle` — *Unverified: no doc comment*
<a id="member-cardan"></a>
- `readonly cardan?: VehicleCardan` — *Unverified: no doc comment*
<a id="member-telescope"></a>
- `readonly telescope?: VehicleTelescope` — *Unverified: no doc comment*
<a id="member-ratio"></a>
- `readonly ratio: number` — Rack travel or Pitman arc in m per radian of positive pinion rotation.

## See Also

[`VehicleColumnOptions`](VehicleColumnOptions.md) · [`VehicleColumnState`](VehicleColumnState.md) · [`VehicleSteeringRotor`](VehicleSteeringRotor.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-column.ts#L75`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-column.ts#L75)

<!-- END GENERATED -->
