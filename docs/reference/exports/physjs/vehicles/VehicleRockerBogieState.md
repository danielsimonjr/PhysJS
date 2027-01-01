[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleRockerBogieState

# VehicleRockerBogieState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-rocker-bogie.ts:110`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-rocker-bogie.ts#L110)

**Usage**

```ts
interface VehicleRockerBogieState
```

Live state of the physical rocker-bogie linkage and differential bar.

## Import

```ts
import type { VehicleRockerBogieState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleRockerBogieState
```

## Public Members

<a id="member-left"></a>
- `readonly left: VehicleRockerBogieSideState` — *Unverified: no doc comment*
<a id="member-right"></a>
- `readonly right: VehicleRockerBogieSideState` — *Unverified: no doc comment*
<a id="member-differentialerror"></a>
- `readonly differentialError: number` — Differential bar closure residual theta_L_rel + theta_R_rel, rad.
<a id="member-differentialtorque"></a>
- `readonly differentialTorque: number` — Signed differential bar reaction torque about chassis +X on each rocker, N m.
<a id="member-chassisdifferentialtorque"></a>
- `readonly chassisDifferentialTorque: number` — Net reaction torque transmitted to the chassis about +X (-2 * differentialTorque), N m.

## See Also

[`getVehicleRockerBogieState`](getVehicleRockerBogieState.md) · [`VehicleRockerBogie`](VehicleRockerBogie.md) · [`VehicleRockerBogieLinkOptions`](VehicleRockerBogieLinkOptions.md) · [`VehicleRockerBogieOptions`](VehicleRockerBogieOptions.md) · [`VehicleRockerBogieSideHandles`](VehicleRockerBogieSideHandles.md) · [`VehicleRockerBogieSideState`](VehicleRockerBogieSideState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-rocker-bogie.ts#L110`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-rocker-bogie.ts#L110)

<!-- END GENERATED -->
