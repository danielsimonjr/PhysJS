[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleRockerBogieSideState

# VehicleRockerBogieSideState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-rocker-bogie.ts:89`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/vehicle-rocker-bogie.ts#L89)

**Usage**

```ts
interface VehicleRockerBogieSideState
```

Live kinematic and bearing-reaction telemetry for one side of the rocker-bogie linkage.

## Import

```ts
import type { VehicleRockerBogieSideState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleRockerBogieSideState
```

## Public Members

<a id="member-rocker"></a>
- `readonly rocker: BodyHandle` — *Unverified: no doc comment*
<a id="member-bogie"></a>
- `readonly bogie: BodyHandle` — *Unverified: no doc comment*
<a id="member-rockerjoint"></a>
- `readonly rockerJoint: JointHandle` — *Unverified: no doc comment*
<a id="member-bogiejoint"></a>
- `readonly bogieJoint: JointHandle` — *Unverified: no doc comment*
<a id="member-rockerangle"></a>
- `readonly rockerAngle: number` — Rocker pitch relative to chassis about chassis +X (rad) and rate (rad/s).
<a id="member-rockerspeed"></a>
- `readonly rockerSpeed: number` — *Unverified: no doc comment*
<a id="member-bogieangle"></a>
- `readonly bogieAngle: number` — Bogie pitch relative to rocker about chassis +X (rad) and rate (rad/s).
<a id="member-bogiespeed"></a>
- `readonly bogieSpeed: number` — *Unverified: no doc comment*
<a id="member-wheelcenters"></a>
- `readonly wheelCenters: readonly (readonly number[])[]` — Live world hub centers of the three wheels on this side (front, mid, rear).
<a id="member-rockerforce"></a>
- `readonly rockerForce: readonly number[]` — World bearing reactions (N, N m).
<a id="member-rockertorque"></a>
- `readonly rockerTorque: readonly number[]` — *Unverified: no doc comment*
<a id="member-bogieforce"></a>
- `readonly bogieForce: readonly number[]` — *Unverified: no doc comment*
<a id="member-bogietorque"></a>
- `readonly bogieTorque: readonly number[]` — *Unverified: no doc comment*

## See Also

[`getVehicleRockerBogieState`](getVehicleRockerBogieState.md) · [`VehicleRockerBogie`](VehicleRockerBogie.md) · [`VehicleRockerBogieLinkOptions`](VehicleRockerBogieLinkOptions.md) · [`VehicleRockerBogieOptions`](VehicleRockerBogieOptions.md) · [`VehicleRockerBogieSideHandles`](VehicleRockerBogieSideHandles.md) · [`VehicleRockerBogieState`](VehicleRockerBogieState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-rocker-bogie.ts#L89`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/vehicle-rocker-bogie.ts#L89)

<!-- END GENERATED -->
