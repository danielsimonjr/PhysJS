[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleTrailingArmState

# VehicleTrailingArmState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-trailing.ts:48`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-trailing.ts#L48)

**Usage**

```ts
interface VehicleTrailingArmState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleTrailingArmState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleTrailingArmState
```

## Public Members

<a id="member-angle"></a>
- `readonly angle: number` — Hinge displacement and speed, positive for compression at assembly (rad, rad/s).
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-center"></a>
- `readonly center: Vec` — World arm centre, hinge axis and carrier +X axis.
<a id="member-axis"></a>
- `readonly axis: Vec` — *Unverified: no doc comment*
<a id="member-axle"></a>
- `readonly axle: Vec` — *Unverified: no doc comment*
<a id="member-camber"></a>
- `readonly camber: number` — Bearing tilt and projected wheel heading relative to the chassis (rad), before tyre camber.
<a id="member-heading"></a>
- `readonly heading: number` — *Unverified: no doc comment*
<a id="member-pivotgap"></a>
- `readonly pivotGap: number` — Anchor residuals at the pivot and carrier (m).
<a id="member-carriergap"></a>
- `readonly carrierGap: number` — *Unverified: no doc comment*
<a id="member-pivotforce"></a>
- `readonly pivotForce: Vec` — Last world-space reactions on the arm at the pivot and on the carrier at the hub.
<a id="member-pivottorque"></a>
- `readonly pivotTorque: Vec` — *Unverified: no doc comment*
<a id="member-carrierforce"></a>
- `readonly carrierForce: Vec` — *Unverified: no doc comment*
<a id="member-carriertorque"></a>
- `readonly carrierTorque: Vec` — *Unverified: no doc comment*

## See Also

[`VehicleTrailingArm`](VehicleTrailingArm.md) · [`VehicleTrailingArmOptions`](VehicleTrailingArmOptions.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-trailing.ts#L48`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-trailing.ts#L48)

<!-- END GENERATED -->
