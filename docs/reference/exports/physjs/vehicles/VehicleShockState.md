[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleShockState

# VehicleShockState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-axle.ts:98`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/vehicle-axle.ts#L98)

**Usage**

```ts
interface VehicleShockState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleShockState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleShockState
```

## Public Members

<a id="member-mount"></a>
- `readonly mount: readonly number[]` — Eye positions in world metres.
<a id="member-pickup"></a>
- `readonly pickup: readonly number[]` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length: number` — Axial length (m), extension speed (m/s) and free minus current length (m).
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-compression"></a>
- `readonly compression: number` — *Unverified: no doc comment*
<a id="member-motionratio"></a>
- `readonly motionRatio?: number` — Signed extension speed divided by hub travel speed, when defined.
<a id="member-stops"></a>
- `readonly stops?: VehicleStopState` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: readonly number[]` — Last reaction on the suspension at the pickup in world N.
<a id="member-elasticenergy"></a>
- `readonly elasticEnergy: number` — Stored energy (J) and instantaneous viscous loss (W).
<a id="member-dampingpower"></a>
- `readonly dampingPower: number` — *Unverified: no doc comment*

## See Also

[`VehicleAntiRollArm`](VehicleAntiRollArm.md) · [`VehicleAntiRollArmState`](VehicleAntiRollArmState.md) · [`VehicleAntiRollOptions`](VehicleAntiRollOptions.md) · [`VehicleAntiRollState`](VehicleAntiRollState.md) · [`VehicleAxles`](VehicleAxles.md) · [`VehicleShockOptions`](VehicleShockOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-axle.ts#L98`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/vehicle-axle.ts#L98)

<!-- END GENERATED -->
