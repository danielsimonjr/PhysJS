[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleAntiRollArmState

# VehicleAntiRollArmState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-axle.ts:67`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-axle.ts#L67)

**Usage**

```ts
interface VehicleAntiRollArmState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleAntiRollArmState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleAntiRollArmState
```

## Public Members

<a id="member-angle"></a>
- `readonly angle: number` — Crank rotation about chassis +X (rad), and rate (rad/s).
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-tip"></a>
- `readonly tip: readonly number[]` — World-space drop-link endpoints, on crank and suspension respectively.
<a id="member-pickup"></a>
- `readonly pickup: readonly number[]` — *Unverified: no doc comment*
<a id="member-linkerror"></a>
- `readonly linkError: number` — Current minus imposed drop-link length (m).
<a id="member-momentarm"></a>
- `readonly momentArm: number` — Signed perpendicular lever for a unit link tension, about +X (m).
<a id="member-force"></a>
- `readonly force: readonly number[]` — Constraint force on the suspension at the pickup in world N.
<a id="member-pivotforce"></a>
- `readonly pivotForce: readonly number[]` — Chassis bearing reactions on the crank, world N and N m.
<a id="member-pivottorque"></a>
- `readonly pivotTorque: readonly number[]` — *Unverified: no doc comment*
<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-pivot"></a>
- `readonly pivot: JointHandle` — *Unverified: no doc comment*
<a id="member-link"></a>
- `readonly link: JointHandle` — *Unverified: no doc comment*
<a id="member-torsion"></a>
- `readonly torsion: JointHandle` — Shared by the left and right cranks of this axle.

## See Also

[`VehicleAntiRollArm`](VehicleAntiRollArm.md) · [`VehicleAntiRollOptions`](VehicleAntiRollOptions.md) · [`VehicleAntiRollState`](VehicleAntiRollState.md) · [`VehicleAxles`](VehicleAxles.md) · [`VehicleShockOptions`](VehicleShockOptions.md) · [`VehicleShockState`](VehicleShockState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-axle.ts#L67`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-axle.ts#L67)

<!-- END GENERATED -->
