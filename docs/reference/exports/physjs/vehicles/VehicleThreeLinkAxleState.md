[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleThreeLinkAxleState

# VehicleThreeLinkAxleState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-three-link.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-three-link.ts#L80)

**Usage**

```ts
interface VehicleThreeLinkAxleState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleThreeLinkAxleState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleThreeLinkAxleState
```

## Public Members

<a id="member-forward"></a>
- `readonly forward: Vec` — World +Z direction of the tube and its angular velocity (rad/s).
<a id="member-angularvelocity"></a>
- `readonly angularVelocity: Vec` — *Unverified: no doc comment*
<a id="member-camber"></a>
- `readonly camber: number` — Bearing tilt and projected rolling heading in radians, before tyre alignment.
<a id="member-heading"></a>
- `readonly heading: number` — *Unverified: no doc comment*
<a id="member-triangle"></a>
- `readonly triangle: VehicleAxleLinkState` — *Unverified: no doc comment*
<a id="member-lower"></a>
- `readonly lower: VehicleAxleLinkState` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: Vec` — *Unverified: no doc comment*
<a id="member-axle"></a>
- `readonly axle: Vec` — *Unverified: no doc comment*
<a id="member-center"></a>
- `readonly center: Vec` — Tube centre, centre velocity and rightward bearing axis in world coordinates.
<a id="member-carriergap"></a>
- `readonly carrierGap: number` — *Unverified: no doc comment*
<a id="member-carrierforce"></a>
- `readonly carrierForce: Vec` — Last world-space reaction on this side's carrier at the hub.
<a id="member-carriertorque"></a>
- `readonly carrierTorque: Vec` — *Unverified: no doc comment*

## See Also

[`VehicleAxleLink`](VehicleAxleLink.md) · [`VehicleAxleLinkOptions`](VehicleAxleLinkOptions.md) · [`VehicleAxleLinkState`](VehicleAxleLinkState.md) · [`VehicleThreeLinkAxle`](VehicleThreeLinkAxle.md) · [`VehicleThreeLinkAxleOptions`](VehicleThreeLinkAxleOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-three-link.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-three-link.ts#L80)

<!-- END GENERATED -->
