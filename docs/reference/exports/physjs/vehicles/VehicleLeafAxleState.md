[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleLeafAxleState

# VehicleLeafAxleState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-leaf.ts:47`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-leaf.ts#L47)

**Usage**

```ts
interface VehicleLeafAxleState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleLeafAxleState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleLeafAxleState
```

## Public Members

<a id="member-center"></a>
- `readonly center: Vec` — Tube centre, centre velocity and rightward bearing axis in world coordinates.
<a id="member-velocity"></a>
- `readonly velocity: Vec` — *Unverified: no doc comment*
<a id="member-axle"></a>
- `readonly axle: Vec` — *Unverified: no doc comment*
<a id="member-heave"></a>
- `readonly heave: number` — Travel from assembly along tube +Y and rate, m and m/s.
<a id="member-heavespeed"></a>
- `readonly heaveSpeed: number` — *Unverified: no doc comment*
<a id="member-roll"></a>
- `readonly roll: number` — Roll relative to chassis around +Z (right wheel rising), rad and rad/s.
<a id="member-rollspeed"></a>
- `readonly rollSpeed: number` — *Unverified: no doc comment*
<a id="member-guidegap"></a>
- `readonly guideGap: number` — Constrained translation residual and side-specific hub attachment gap, m.
<a id="member-carriergap"></a>
- `readonly carrierGap: number` — *Unverified: no doc comment*
<a id="member-guideforce"></a>
- `readonly guideForce: Vec` — Last world-space reaction on the whole tube at the chassis guide point.
<a id="member-guidetorque"></a>
- `readonly guideTorque: Vec` — *Unverified: no doc comment*
<a id="member-carrierforce"></a>
- `readonly carrierForce: Vec` — Last world-space reaction on this side's carrier at the hub.
<a id="member-carriertorque"></a>
- `readonly carrierTorque: Vec` — *Unverified: no doc comment*

## See Also

[`VehicleLeafAxle`](VehicleLeafAxle.md) · [`VehicleLeafAxleOptions`](VehicleLeafAxleOptions.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-leaf.ts#L47`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-leaf.ts#L47)

<!-- END GENERATED -->
