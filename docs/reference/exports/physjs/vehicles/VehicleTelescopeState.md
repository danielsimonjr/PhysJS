[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleTelescopeState

# VehicleTelescopeState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-telescope.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-telescope.ts#L39)

**Usage**

```ts
interface VehicleTelescopeState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleTelescopeState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleTelescopeState
```

## Public Members

<a id="member-axis"></a>
- `readonly axis: readonly number[]` — Extension axis in world coordinates, pointing towards the driver.
<a id="member-length"></a>
- `readonly length: number` — Measured separation (m), rate (m/s) and commanded rest length (m).
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-target"></a>
- `readonly target: number` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: number` — Last axial force on the handwheel (N), including all travel stops.
<a id="member-springforce"></a>
- `readonly springForce: number` — Axial spring and dashpot force without stops (N).
<a id="member-stopforce"></a>
- `readonly stopForce: number` — Remaining force from buffers and hard stops (N).
<a id="member-stops"></a>
- `readonly stops?: VehicleStopState` — *Unverified: no doc comment*
<a id="member-torque"></a>
- `readonly torque: number` — Spline torque on the handwheel about positive steering (N m).
<a id="member-elasticenergy"></a>
- `readonly elasticEnergy: number` — Recoverable spring and buffer energy (J), instantaneous dashpot loss (W).
<a id="member-dampingpower"></a>
- `readonly dampingPower: number` — *Unverified: no doc comment*
<a id="member-sleeve"></a>
- `readonly sleeve: BodyHandle` — *Unverified: no doc comment*
<a id="member-joint"></a>
- `readonly joint: JointHandle` — Prismatic spline between sleeve and sliding handwheel.

## See Also

[`VehicleTelescope`](VehicleTelescope.md) · [`VehicleTelescopeOptions`](VehicleTelescopeOptions.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-telescope.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-telescope.ts#L39)

<!-- END GENERATED -->
