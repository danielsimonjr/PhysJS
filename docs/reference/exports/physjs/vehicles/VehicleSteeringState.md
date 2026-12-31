[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleSteeringState

# VehicleSteeringState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-steering.ts:107`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/vehicle-steering.ts#L107)

**Usage**

```ts
interface VehicleSteeringState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleSteeringState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleSteeringState
```

## Public Members

<a id="member-column"></a>
- `readonly column?: VehicleColumnState` — *Unverified: no doc comment*
<a id="member-pitman"></a>
- `readonly pitman?: VehiclePitmanState` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: number` — Rack travel or Pitman arc length, target (m) and speed (m/s).
<a id="member-target"></a>
- `readonly target: number` — *Unverified: no doc comment*
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: number` — Drive and end-stop effort conjugate to rack displacement or arm arc length, in N.
<a id="member-stopforce"></a>
- `readonly stopForce: number` — *Unverified: no doc comment*
<a id="member-pinionangle"></a>
- `readonly pinionAngle: number` — Pinion angle (rad), speed (rad/s) and torque delivered to the rack (N m).
<a id="member-pinionspeed"></a>
- `readonly pinionSpeed: number` — *Unverified: no doc comment*
<a id="member-piniontorque"></a>
- `readonly pinionTorque: number` — *Unverified: no doc comment*
<a id="member-tieforce"></a>
- `readonly tieForce: number` — Sum of both tie-rod reactions on the rack along +X, N.
<a id="member-left"></a>
- `readonly left: VehicleTieRodState` — *Unverified: no doc comment*
<a id="member-right"></a>
- `readonly right: VehicleTieRodState` — *Unverified: no doc comment*
<a id="member-toe"></a>
- `readonly toe: number` — Left minus right wheel heading, rad. Positive denotes toe-in.
<a id="member-ackermannerror"></a>
- `readonly ackermannError: number` — Dimensionless rear-axle intersection residual, using the moving hub locations.
<a id="member-body"></a>
- `readonly body: BodyHandle` — Translating rack or swinging centre link.
<a id="member-joint"></a>
- `readonly joint: JointHandle` — Prismatic rack guide or rotary Pitman pivot.
<a id="member-travel"></a>
- `readonly travel: number` — Signed rack displacement or Pitman arc length for steering input +1, in m.

## See Also

[`VehicleSteeringOptions`](VehicleSteeringOptions.md) · [`VehicleSteeringRack`](VehicleSteeringRack.md) · [`VehicleTieRod`](VehicleTieRod.md) · [`VehicleTieRodState`](VehicleTieRodState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-steering.ts#L107`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/vehicle-steering.ts#L107)

<!-- END GENERATED -->
