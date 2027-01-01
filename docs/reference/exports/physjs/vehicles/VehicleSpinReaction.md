[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleSpinReaction

# VehicleSpinReaction

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-spin.ts:9`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-spin.ts#L9)

**Usage**

```ts
interface VehicleSpinReaction
```

One bearing's change of direction. Vectors are expressed in the world frame.

## Import

```ts
import type { VehicleSpinReaction } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleSpinReaction
```

## Public Members

<a id="member-axis"></a>
- `readonly axis: Vec` — Measured entering axis and predicted end axis, both unit vectors.
<a id="member-predictedaxis"></a>
- `readonly predictedAxis: Vec` — *Unverified: no doc comment*
<a id="member-angularmomentum"></a>
- `readonly angularMomentum: Vec` — Predicted spin angular momentum, kg m²/s.
<a id="member-transporttorque"></a>
- `readonly transportTorque: Vec` — Torque in N m due to changing the axis, in addition to the scalar spin reaction.

## See Also

[`VehicleSpinTransport`](VehicleSpinTransport.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`AxleHalfShafts`](AxleHalfShafts.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-spin.ts#L9`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-spin.ts#L9)

<!-- END GENERATED -->
