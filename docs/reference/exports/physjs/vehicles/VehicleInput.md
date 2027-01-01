[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleInput

# VehicleInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:321`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle.ts#L321)

**Usage**

```ts
interface VehicleInput
```

Control inputs for the vehicle.

## Import

```ts
import type { VehicleInput } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleInput
```

## Public Members

<a id="member-throttle"></a>
- `readonly throttle: number` — *Unverified: no doc comment*
<a id="member-brake"></a>
- `readonly brake: number` — *Unverified: no doc comment*
<a id="member-steering"></a>
- `readonly steering: number` — Signed steering in [-1,1]. Positive steers toward +X.
<a id="member-steeringmode"></a>
- `readonly steeringMode?: VehicleSteeringMode` — Optional runtime steering mode override ('ackermann', 'counter' or 'crab').
<a id="member-nextsteering"></a>
- `readonly nextSteering?: number` — Optional end-of-step Ackermann steering for spin transport only, in [-1,1].
<a id="member-gear"></a>
- `readonly gear: number | "auto"` — -1 reverse, 0 neutral, 1 through gears.length forward, or 'auto' for automatic shifting.
<a id="member-clutch"></a>
- `readonly clutch?: number` — Engagement fraction. Mapped engine clutch defaults to one. Shaft converter lockup defaults to zero.
<a id="member-ignition"></a>
- `readonly ignition?: boolean` — Shaft engine commands. Ignition defaults on and starter defaults off.
<a id="member-starter"></a>
- `readonly starter?: boolean` — *Unverified: no doc comment*
<a id="member-differentiallocks"></a>
- `readonly differentialLocks?: DifferentialLocks` — Independent axle and center clutch commands for shaftDrive.driveline.

## See Also

[`applyVehicle`](applyVehicle.md) · [`createVehicle`](createVehicle.md) · [`CVTVehicleOptions`](CVTVehicleOptions.md) · [`getVehicleState`](getVehicleState.md) · [`MultiAxleVehicleOptions`](MultiAxleVehicleOptions.md) · [`setVehicleState`](setVehicleState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L321`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle.ts#L321)

<!-- END GENERATED -->
