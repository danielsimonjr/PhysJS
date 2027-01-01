[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehiclePitmanState

# VehiclePitmanState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-pitman.ts:56`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-pitman.ts#L56)

**Usage**

```ts
interface VehiclePitmanState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehiclePitmanState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehiclePitmanState
```

## Public Members

<a id="member-angle"></a>
- `readonly angle: number` — Rotation and rate around chassis −Y (rad, rad/s). Positive sweeps the link to +X.
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-torque"></a>
- `readonly torque: number` — Motor or mesh torque and end stop torque on the arm, N m.
<a id="member-stoptorque"></a>
- `readonly stopTorque: number` — *Unverified: no doc comment*
<a id="member-displacement"></a>
- `readonly displacement: Vec` — Displacement of the centre link from neutral in current chassis axes (m).
<a id="member-center"></a>
- `readonly center: Vec` — Mass centres and linear velocities in world axes.
<a id="member-velocity"></a>
- `readonly velocity: Vec` — *Unverified: no doc comment*
<a id="member-armcenter"></a>
- `readonly armCenter: Vec` — *Unverified: no doc comment*
<a id="member-armvelocity"></a>
- `readonly armVelocity: Vec` — *Unverified: no doc comment*
<a id="member-pivotforce"></a>
- `readonly pivotForce: Vec` — Reactions on the arm at the pivot, and on the link at the journal and idler, N.
<a id="member-journalforce"></a>
- `readonly journalForce: Vec` — *Unverified: no doc comment*
<a id="member-idlerforce"></a>
- `readonly idlerForce: Vec` — *Unverified: no doc comment*
<a id="member-journalgap"></a>
- `readonly journalGap: number` — Universal anchor gap, idler length error and idler displacement along +Y, m.
<a id="member-idlererror"></a>
- `readonly idlerError: number` — *Unverified: no doc comment*
<a id="member-heighterror"></a>
- `readonly heightError: number` — *Unverified: no doc comment*
<a id="member-arm"></a>
- `readonly arm: BodyHandle` — *Unverified: no doc comment*
<a id="member-lever"></a>
- `readonly lever: number` — *Unverified: no doc comment*
<a id="member-journal"></a>
- `readonly journal: JointHandle` — Arm to centre link universal and chassis to centre link idler constraints.
<a id="member-idler"></a>
- `readonly idler: JointHandle` — *Unverified: no doc comment*
<a id="member-plane"></a>
- `readonly plane: JointHandle` — *Unverified: no doc comment*

## See Also

[`VehiclePitman`](VehiclePitman.md) · [`VehiclePitmanOptions`](VehiclePitmanOptions.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-pitman.ts#L56`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-pitman.ts#L56)

<!-- END GENERATED -->
