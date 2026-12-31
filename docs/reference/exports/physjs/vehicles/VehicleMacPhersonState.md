[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleMacPhersonState

# VehicleMacPhersonState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-macpherson.ts:64`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-macpherson.ts#L64)

**Usage**

```ts
interface VehicleMacPhersonState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleMacPhersonState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleMacPhersonState
```

## Public Members

<a id="member-armcenter"></a>
- `readonly armCenter: Vec` — World mass centres and strut axis from seat to mount.
<a id="member-sleevecenter"></a>
- `readonly sleeveCenter: Vec` — *Unverified: no doc comment*
<a id="member-axis"></a>
- `readonly axis: Vec` — *Unverified: no doc comment*
<a id="member-camber"></a>
- `readonly camber: number` — Bearing tilt before tyre camber, in radians.
<a id="member-angle"></a>
- `readonly angle: number` — Lower arm rotation around the back-to-front axis, rad and rad/s.
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-slide"></a>
- `readonly slide: number` — Upright travel in the sleeve, positive in compression, m and m/s.
<a id="member-slidespeed"></a>
- `readonly slideSpeed: number` — *Unverified: no doc comment*
<a id="member-pivotgap"></a>
- `readonly pivotGap: number` — Anchor and transverse guide errors in m.
<a id="member-ballgap"></a>
- `readonly ballGap: number` — *Unverified: no doc comment*
<a id="member-topgap"></a>
- `readonly topGap: number` — *Unverified: no doc comment*
<a id="member-guidegap"></a>
- `readonly guideGap: number` — *Unverified: no doc comment*
<a id="member-pivotforce"></a>
- `readonly pivotForce: Vec` — Last world reactions on arm and sleeve at the chassis.
<a id="member-topforce"></a>
- `readonly topForce: Vec` — *Unverified: no doc comment*
<a id="member-ballforce"></a>
- `readonly ballForce: Vec` — Last world reactions on the upright, excluding the spring and tie rod.
<a id="member-guideforce"></a>
- `readonly guideForce: Vec` — *Unverified: no doc comment*
<a id="member-guidetorque"></a>
- `readonly guideTorque: Vec` — *Unverified: no doc comment*

## See Also

[`VehicleMacPherson`](VehicleMacPherson.md) · [`VehicleMacPhersonOptions`](VehicleMacPhersonOptions.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-macpherson.ts#L64`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-macpherson.ts#L64)

<!-- END GENERATED -->
