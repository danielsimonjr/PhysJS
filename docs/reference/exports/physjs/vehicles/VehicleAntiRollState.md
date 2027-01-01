[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleAntiRollState

# VehicleAntiRollState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-axle.ts:85`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle-axle.ts#L85)

**Usage**

```ts
interface VehicleAntiRollState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleAntiRollState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleAntiRollState
```

## Public Members

<a id="member-left"></a>
- `readonly left: VehicleAntiRollArmState` — *Unverified: no doc comment*
<a id="member-right"></a>
- `readonly right: VehicleAntiRollArmState` — *Unverified: no doc comment*
<a id="member-twist"></a>
- `readonly twist: number` — Right minus left angle and angular speed, rad and rad/s.
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-torque"></a>
- `readonly torque: number` — Last mean spring-damper torque on right crank about +X, N m.
<a id="member-elasticenergy"></a>
- `readonly elasticEnergy: number` — Stored energy (J) and instantaneous viscous loss (W) for this axle.
<a id="member-dampingpower"></a>
- `readonly dampingPower: number` — *Unverified: no doc comment*

## See Also

[`VehicleAntiRollArm`](VehicleAntiRollArm.md) · [`VehicleAntiRollArmState`](VehicleAntiRollArmState.md) · [`VehicleAntiRollOptions`](VehicleAntiRollOptions.md) · [`VehicleAxles`](VehicleAxles.md) · [`VehicleShockOptions`](VehicleShockOptions.md) · [`VehicleShockState`](VehicleShockState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-axle.ts#L85`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle-axle.ts#L85)

<!-- END GENERATED -->
