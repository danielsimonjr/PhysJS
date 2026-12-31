[PhysJS Reference](../../index.md) / [Dynamics](index.md) / RayVehicleWheelOptions

# RayVehicleWheelOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:37`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/dynamics/ray-vehicle.ts#L37)

**Usage**

```ts
interface RayVehicleWheelOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { RayVehicleWheelOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RayVehicleWheelOptions
```

## Public Members

<a id="member-anchor"></a>
- `readonly anchor: NumericInput` — Suspension top in the authored chassis frame, in metres.
<a id="member-direction"></a>
- `readonly direction: NumericInput` — *Unverified: no doc comment*
<a id="member-axle"></a>
- `readonly axle: NumericInput` — *Unverified: no doc comment*
<a id="member-restlength"></a>
- `readonly restLength: number` — *Unverified: no doc comment*
<a id="member-radius"></a>
- `readonly radius: number` — *Unverified: no doc comment*
<a id="member-maxtravel"></a>
- `readonly maxTravel?: number` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness?: number` — Spring and damper coefficients per unit chassis mass.
<a id="member-compression"></a>
- `readonly compression?: number` — *Unverified: no doc comment*
<a id="member-relaxation"></a>
- `readonly relaxation?: number` — *Unverified: no doc comment*
<a id="member-maxforce"></a>
- `readonly maxForce?: number` — *Unverified: no doc comment*
<a id="member-frictionslip"></a>
- `readonly frictionSlip?: number` — *Unverified: no doc comment*
<a id="member-sidestiffness"></a>
- `readonly sideStiffness?: number` — *Unverified: no doc comment*
<a id="member-steering"></a>
- `readonly steering?: number` — Steering angle in radians about the negative suspension direction.
<a id="member-engineforce"></a>
- `readonly engineForce?: number` — *Unverified: no doc comment*
<a id="member-brake"></a>
- `readonly brake?: number` — Brake impulse limit per update, in N s.

## See Also

[`addRayVehicleWheel`](addRayVehicleWheel.md) · [`createRayVehicle`](createRayVehicle.md) · [`getRayVehicleState`](getRayVehicleState.md) · [`RayVehicle`](RayVehicle.md) · [`RayVehicleContact`](RayVehicleContact.md) · [`RayVehicleOptions`](RayVehicleOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L37`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/dynamics/ray-vehicle.ts#L37)

<!-- END GENERATED -->
