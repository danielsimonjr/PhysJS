[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleCardanState

# VehicleCardanState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-cardan.ts:53`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-cardan.ts#L53)

**Usage**

```ts
interface VehicleCardanState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleCardanState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleCardanState
```

## Public Members

<a id="member-angle"></a>
- `readonly angle: number` — Output angle in radians and speed in rad/s relative to the chassis.
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-intermediateangle"></a>
- `readonly intermediateAngle?: number` — Intermediate angle and speed. Present for a double Cardan assembly.
<a id="member-intermediatespeed"></a>
- `readonly intermediateSpeed?: number` — *Unverified: no doc comment*
<a id="member-handwheeltorque"></a>
- `readonly handwheelTorque: number` — Torques on the upper rotor (handwheel or sleeve) and output shaft about their signed axes in N m.
<a id="member-outputtorque"></a>
- `readonly outputTorque: number` — *Unverified: no doc comment*
<a id="member-error"></a>
- `readonly error: number` — Peak absolute right-angle error (rad) and cross center separation (m).
<a id="member-drift"></a>
- `readonly drift: number` — *Unverified: no doc comment*
<a id="member-output"></a>
- `readonly output: BodyHandle` — *Unverified: no doc comment*
<a id="member-bearing"></a>
- `readonly bearing: JointHandle` — *Unverified: no doc comment*
<a id="member-lower"></a>
- `readonly lower: JointHandle` — *Unverified: no doc comment*
<a id="member-intermediate"></a>
- `readonly intermediate?: { readonly shaft: BodyHandle; readonly bearing: JointHandle; readonly upper: JointHandle; }` — *Unverified: no doc comment*

## See Also

[`VehicleCardan`](VehicleCardan.md) · [`VehicleCardanOptions`](VehicleCardanOptions.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-cardan.ts#L53`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-cardan.ts#L53)

<!-- END GENERATED -->
