[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleColumnState

# VehicleColumnState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-column.ts:87`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-column.ts#L87)

**Usage**

```ts
interface VehicleColumnState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleColumnState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleColumnState
```

## Public Members

<a id="member-cardan"></a>
- `readonly cardan?: VehicleCardanState` — *Unverified: no doc comment*
<a id="member-telescope"></a>
- `readonly telescope?: VehicleTelescopeState` — *Unverified: no doc comment*
<a id="member-target"></a>
- `readonly target: number` — Handwheel target, actual angle and speed, rad and rad/s.
<a id="member-angle"></a>
- `readonly angle: number` — *Unverified: no doc comment*
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-twist"></a>
- `readonly twist: number` — Input end of the torsion bar relative to pinion, rad and rad/s.
<a id="member-twistspeed"></a>
- `readonly twistSpeed: number` — *Unverified: no doc comment*
<a id="member-drivertorque"></a>
- `readonly driverTorque: number` — Last driver torque at the upper bearing, bar and electric motor torques on the pinion, N m.
<a id="member-bartorque"></a>
- `readonly barTorque: number` — *Unverified: no doc comment*
<a id="member-assisttorque"></a>
- `readonly assistTorque: number` — *Unverified: no doc comment*
<a id="member-energy"></a>
- `readonly energy: number` — Elastic energy in J and nonnegative damping loss in W.
<a id="member-dampingpower"></a>
- `readonly dampingPower: number` — *Unverified: no doc comment*
<a id="member-mesherror"></a>
- `readonly meshError: number` — Signed travel (rack or arc) minus ideal geared position, in m.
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
<a id="member-ratio"></a>
- `readonly ratio: number` — Rack travel or Pitman arc in m per radian of positive pinion rotation.

## See Also

[`VehicleColumnOptions`](VehicleColumnOptions.md) · [`VehicleSteeringColumn`](VehicleSteeringColumn.md) · [`VehicleSteeringRotor`](VehicleSteeringRotor.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-column.ts#L87`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-column.ts#L87)

<!-- END GENERATED -->
