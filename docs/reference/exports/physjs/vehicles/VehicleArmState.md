[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleArmState

# VehicleArmState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-wishbone.ts:65`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-wishbone.ts#L65)

**Usage**

```ts
interface VehicleArmState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleArmState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleArmState
```

## Public Members

<a id="member-angle"></a>
- `readonly angle: number` — Rotation and rotation rate around local +Z, relative to assembly.
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-deflection"></a>
- `readonly deflection: readonly number[]` — Pivot offset in chassis XYZ (m) and its derivative (m/s).
<a id="member-deflectionrate"></a>
- `readonly deflectionRate: readonly number[]` — *Unverified: no doc comment*
<a id="member-ballgap"></a>
- `readonly ballGap: number` — Residual separation at the outer ball joint, m.
<a id="member-plasticoffset"></a>
- `readonly plasticOffset?: readonly number[]` — Signed permanent set along each chassis axis (m) and cumulative plastic loss (J).
<a id="member-plasticwork"></a>
- `readonly plasticWork?: number` — *Unverified: no doc comment*
<a id="member-elasticenergy"></a>
- `readonly elasticEnergy: number` — Recoverable bushing energy (J) and instantaneous damping loss (W). Zero at a rigid pin.
<a id="member-dampingpower"></a>
- `readonly dampingPower: number` — *Unverified: no doc comment*
<a id="member-pivotforce"></a>
- `readonly pivotForce: readonly number[]` — Reactions on the arm at the pivot and on the carrier at the ball, in world N.
<a id="member-ballforce"></a>
- `readonly ballForce: readonly number[]` — *Unverified: no doc comment*

## See Also

[`VehicleArm`](VehicleArm.md) · [`VehicleArmOptions`](VehicleArmOptions.md) · [`VehicleWishbone`](VehicleWishbone.md) · [`VehicleWishboneOptions`](VehicleWishboneOptions.md) · [`VehicleWishboneState`](VehicleWishboneState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-wishbone.ts#L65`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-wishbone.ts#L65)

<!-- END GENERATED -->
